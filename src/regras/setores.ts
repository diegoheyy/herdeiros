import {
  LADO_DO_QUARTO,
  daEquipe,
  quadradoDoQuarto,
  type Acao,
  type ChaveQuarto,
  type Estado,
  type Evento,
  type IdCultura,
  type IdFuncao,
  type MotivoDaRecusa,
  type Setor,
} from '../contratos';
import { DADOS_DAS_CULTURAS } from '../dados';
import { AREA_DE_CASA, bonusDoSetor, corNova, proximoId, quartoDe } from './campo';
import { comServico, quartoDoJogador } from './campo-acoes';
import { repartir, tratoresParados } from './equipe';
import { culturasLiberadas } from './niveis';
import { Rascunho } from './rascunho';

/**
 * ORGANIZAR AS ÁREAS E AS PESSOAS DE UMA VEZ: juntar, apagar, arrumar todas e mandar alguém para uma área.
 * Ninguém perde o serviço: apagada a área, cada um continua cuidando do mesmo chão.
 */
export type AcaoDeSetores = Extract<Acao, { tipo: 'juntarSetores' | 'apagarSetores' | 'arrumarSetores' | 'mandarParaSetor' | 'pararTodos' | 'repartirPessoas' | 'arrancarPlantas' }>;

const DA_TERRA: readonly IdFuncao[] = ['limpar', 'plantar', 'colher', 'trator'];
const daTerra = (f: IdFuncao | null): f is IdFuncao => f !== null && DA_TERRA.includes(f);

interface Grupo {
  quartos: ChaveQuarto[];
  cultura: IdCultura;
}

const vizinhos = (quarto: ChaveQuarto): ChaveQuarto[] => {
  const { x, y } = quadradoDoQuarto(quarto, 0);
  return [[LADO_DO_QUARTO, 0], [-LADO_DO_QUARTO, 0], [0, LADO_DO_QUARTO], [0, -LADO_DO_QUARTO]].map(([dx, dy]) => quartoDe({ x: x + dx!, y: y + dy! }));
};
const emComum = (a: readonly string[], b: readonly string[]): number => a.reduce((n, q) => n + (b.includes(q) ? 1 : 0), 0);
const meio = (g: Grupo) => {
  const p = g.quartos.map((q) => quadradoDoQuarto(q, 0));
  return { x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length };
};

/**
 * As áreas arrumadas: nenhuma por cima da outra, vizinhos com a mesma cultura juntos, e no máximo uma por pessoa.
 */
export function gruposArrumados(estado: Estado): Grupo[] {
  const setores = estado.campo?.setores ?? [];
  const hortas = setores.filter((s) => s.tipo === 'horta');
  const gente = (estado.gente?.ajudantes ?? []).filter((a) => daTerra(a.funcao)).map((a) => ({ ...a, area: a.area.length ? a.area : AREA_DE_CASA }));
  const fora = new Set<string>([
    ...setores.filter((s) => s.tipo !== 'horta').flatMap((s) => s.quartos),
    ...(estado.sede?.quintal ?? []),
    ...Object.values(estado.bichos?.lugares ?? {}),
    ...(estado.bichos?.mais ?? []).map((m) => m.quarto),
  ]);
  const chao = [...new Set([...hortas.flatMap((s) => s.quartos), ...gente.flatMap((a) => a.area)])].filter((q) => !fora.has(q) && quartoDoJogador(estado, q)).sort();

  // Quem planta manda: vale a cultura de quem cuida do menor pedaço, que é a escolha mais precisa.
  const porTamanho = <T extends { readonly length: number }>(a: T, b: T) => a.length - b.length;
  const plantam = gente.filter((a) => a.funcao === 'plantar').sort((a, b) => porTamanho(a.area, b.area));
  const porArea = [...hortas].sort((a, b) => porTamanho(a.quartos, b.quartos));
  const cultura = new Map(chao.map((q) => [q, (plantam.find((a) => a.area.includes(q)) ?? porArea.find((s) => s.quartos.includes(q)))?.cultura ?? ('alface' as IdCultura)]));

  const grupos: Grupo[] = [];
  const resta = new Set(chao);
  for (const comeco of chao) {
    if (!resta.delete(comeco)) continue;
    const quartos = [comeco];
    for (const q of quartos) for (const v of vizinhos(q)) if (cultura.get(v) === cultura.get(comeco) && resta.delete(v)) quartos.push(v);
    grupos.push({ quartos, cultura: cultura.get(comeco)! });
  }

  const cabem = Math.max(1, gente.length);
  while (grupos.length > cabem) {
    const menor = grupos.reduce((m, g) => (g.quartos.length < m.quartos.length ? g : m));
    grupos.splice(grupos.indexOf(menor), 1);
    const encostam = menor.quartos.flatMap(vizinhos);
    const aqui = meio(menor);
    const nota = (g: Grupo) => {
      const m = meio(g);
      return emComum(encostam, g.quartos) * 1000 - Math.hypot(m.x - aqui.x, m.y - aqui.y);
    };
    const destino = grupos.reduce((m, g) => (nota(g) > nota(m) ? g : m));
    destino.quartos.push(...menor.quartos);
  }
  return grupos;
}

const casasDe = (quartos: readonly ChaveQuarto[]) => [...new Set(quartos)].flatMap((q) => Array.from({ length: LADO_DO_QUARTO ** 2 }, (_, i) => quadradoDoQuarto(q, i)));

export function previaDaLimpeza(estado: Estado, quartos: readonly ChaveQuarto[]): { plantas: number; moedas: number } {
  const rascunho = new Rascunho(estado);
  let plantas = 0;
  let moedas = 0;
  for (const q of casasDe(quartos)) {
    const planta = rascunho.ler(q)?.planta;
    if (!planta) continue;
    plantas++;
    moedas += DADOS_DAS_CULTURAS[planta.cultura].semente;
  }
  return { plantas, moedas };
}

function arrumar(estado: Estado, em: number): Estado {
  const campo = estado.campo!;
  const grupos = gruposArrumados(estado);
  const setores: Setor[] = campo.setores.filter((s) => s.tipo !== 'horta');
  // O nome que ele deu fica com a área que ficou com mais daquele chão.
  const nomes = campo.setores.filter((s) => s.tipo === 'horta' && s.nome);
  // A rotação ligada segue o chão, como o nome.
  const rodam = campo.setores.filter((s) => s.tipo === 'horta' && s.rotacao);
  const novos = grupos.map((g): Setor => {
    const id = proximoId(setores);
    const dono = nomes.reduce<Setor | null>((m, s) => (emComum(s.quartos, g.quartos) > (m ? emComum(m.quartos, g.quartos) : 0) ? s : m), null);
    if (dono) nomes.splice(nomes.indexOf(dono), 1);
    const roda = rodam.reduce<Setor | null>((m, s) => (emComum(s.quartos, g.quartos) > (m ? emComum(m.quartos, g.quartos) : 0) ? s : m), null);
    if (roda) rodam.splice(rodam.indexOf(roda), 1);
    const setor: Setor = { id, tipo: 'horta', nome: dono?.nome ?? '', cor: corNova(id), quartos: g.quartos, cultura: g.cultura, ...(roda && { rotacao: roda.rotacao! }) };
    setores.push(setor);
    return setor;
  });
  let novo: Estado = { ...estado, campo: { ...campo, setores } };
  if (!novos.length) return novo;
  // Todos os da terra entram na área que mais conhecem, e dali se reparte.
  (estado.gente?.ajudantes ?? []).forEach((a, i) => {
    if (!daTerra(a.funcao) || (a.setor !== undefined && setores.some((s) => s.id === a.setor && s.tipo !== 'horta'))) return;
    const s = novos.reduce((m, v) => (emComum(a.area, v.quartos) > emComum(a.area, m.quartos) ? v : m));
    novo = comServico(novo, i, { setor: s.id, area: s.quartos, cultura: s.cultura }, false, em);
  });
  return repartidos(novo, em);
}

/** Cada um no posto que a conta deu; quem já está nele nem larga o que faz. */
function repartidos(estado: Estado, em: number, soParados = false): Estado {
  let novo = estado;
  for (const [i, { setor, trator }] of repartir(estado, soParados)) {
    const a = estado.gente!.ajudantes[i]!;
    const jaEsta = a.setor === setor.id && (trator !== null ? a.trator === trator : daEquipe(a));
    if (jaEsta) continue;
    novo = comServico(novo, i, { ...(trator !== null ? { funcao: 'trator' as const, trator } : { funcao: daEquipe(a) ? a.funcao : ('colher' as const) }), setor: setor.id, area: setor.quartos, cultura: setor.cultura }, false, em);
  }
  return novo;
}

export function executarSetores(estado: Estado, acao: AcaoDeSetores, eventos: Evento[], recusar: (motivo: MotivoDaRecusa) => Estado): Estado {
  const campo = estado.campo;
  if (!campo) return recusar('licencaNaoOferecida');
  switch (acao.tipo) {
    case 'apagarSetores': {
      const fora = new Set(acao.setores ?? campo.setores.map((s) => s.id));
      const setores = campo.setores.filter((s) => !fora.has(s.id));
      if (setores.length === campo.setores.length) return estado;
      const solto = { ...estado, campo: { ...campo, setores } };
      if (!estado.gente) return solto;
      // Continuam no mesmo chão. Fora de área cada um faz um serviço só: quem era da mesma equipe se divide.
      const plantam = new Map<number, number>();
      const ajudantes = estado.gente.ajudantes.map((a) => {
        if (a.setor === undefined || !fora.has(a.setor)) return a;
        const { setor, ...resto } = a;
        if (!daEquipe(a) || campo.setores.find((s) => s.id === setor)?.tipo !== 'horta') return resto;
        const equipe = estado.gente!.ajudantes.filter((b) => b.setor === setor && daEquipe(b));
        if (equipe.length < 2 || new Set(equipe.map((b) => b.funcao)).size > 1) return resto;
        const n = plantam.get(setor) ?? 0;
        plantam.set(setor, n + 1);
        return { ...resto, funcao: n % 2 ? ('plantar' as const) : ('colher' as const), tarefa: null };
      });
      return { ...solto, gente: { ...estado.gente, ajudantes } };
    }

    case 'juntarSetores': {
      const fica = campo.setores.find((s) => s.id === acao.setor);
      const entra = campo.setores.find((s) => s.id === acao.com);
      if (!fica || !entra || fica === entra || fica.tipo !== entra.tipo) return estado;
      const junto: Setor = { ...fica, quartos: [...new Set([...fica.quartos, ...entra.quartos])], ...(!fica.rotacao && entra.rotacao && { rotacao: entra.rotacao }) };
      let novo: Estado = { ...estado, campo: { ...campo, setores: campo.setores.filter((s) => s !== entra).map((s) => (s === fica ? junto : s)) } };
      (estado.gente?.ajudantes ?? []).forEach((a, i) => {
        if (a.setor === fica.id || a.setor === entra.id) novo = comServico(novo, i, { setor: junto.id, area: junto.quartos, cultura: junto.cultura }, false, acao.em);
      });
      return novo;
    }

    case 'pararTodos': {
      let novo = estado;
      (estado.gente?.ajudantes ?? []).forEach((a, i) => {
        if (daTerra(a.funcao) && (acao.setor === undefined || a.setor === acao.setor)) novo = comServico(novo, i, { funcao: null, area: [] }, true, acao.em);
      });
      return novo;
    }

    case 'repartirPessoas': {
      if (!campo.setores.some((s) => s.tipo !== 'pasto' && s.quartos.length)) return recusar('semArea');
      if (!repartir(estado, acao.soParados).size) return recusar('semAjudanteLivre');
      const novo = repartidos(estado, acao.em, acao.soParados);
      const mudaram = novo.gente!.ajudantes.filter((a, i) => a !== estado.gente!.ajudantes[i]).length;
      eventos.push({ tipo: 'repartiu', mudaram, tratores: tratoresParados(estado).length - tratoresParados(novo).length });
      return novo;
    }

    case 'arrancarPlantas': {
      const { plantas, moedas } = previaDaLimpeza(estado, acao.quartos);
      if (!plantas) return estado;
      const rascunho = new Rascunho(estado);
      for (const q of casasDe(acao.quartos)) {
        const quadrado = rascunho.ler(q);
        if (quadrado?.planta) rascunho.gravar(q, { ...quadrado, planta: null });
      }
      eventos.push({ tipo: 'arrancouPlantas', plantas, moedas });
      return { ...estado, lotes: rascunho.pronto().lotes, moedas: estado.moedas + moedas };
    }

    case 'arrumarSetores':
      eventos.push({ tipo: 'arrumouSetores', antes: campo.setores.length });
      return arrumar(estado, acao.em);

    case 'mandarParaSetor': {
      const setor = campo.setores.find((s) => s.id === acao.setor);
      const quem = estado.gente?.ajudantes[acao.ajudante];
      if (!setor || !quem) return estado;
      const funcao = setor.tipo === 'pomar' ? 'colher' : daTerra(quem.funcao) ? quem.funcao : 'colher';
      if (funcao === 'trator' && !bonusDoSetor(campo.estradas, setor)) return recusar('semEstrada');
      if (quem.setor === setor.id && quem.funcao === funcao) return estado;
      const cultura = culturasLiberadas(estado).includes(setor.cultura) ? setor.cultura : quem.cultura;
      return comServico(estado, acao.ajudante, { funcao, setor: setor.id, area: setor.quartos, cultura }, false, acao.em);
    }
  }
}
