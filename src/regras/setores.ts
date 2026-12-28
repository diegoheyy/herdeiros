import {
  LADO_DO_QUARTO,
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
 * As áreas arrumadas: nenhuma por cima da outra, vizinhos com a mesma cultura juntos, e no máximo tantas quantas os
 * ajudantes dão conta (um que planta e um que colhe em cada).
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

  const quantos = (f: IdFuncao) => gente.filter((a) => a.funcao === f).length;
  const cabem = Math.max(1, Math.min(quantos('plantar'), quantos('colher') + quantos('trator')) || gente.length);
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
  const novos = grupos.map((g): Setor => {
    const id = proximoId(setores);
    const dono = nomes.reduce<Setor | null>((m, s) => (emComum(s.quartos, g.quartos) > (m ? emComum(m.quartos, g.quartos) : 0) ? s : m), null);
    if (dono) nomes.splice(nomes.indexOf(dono), 1);
    const setor: Setor = { id, tipo: 'horta', nome: dono?.nome ?? '', cor: corNova(id), quartos: g.quartos, cultura: g.cultura };
    setores.push(setor);
    return setor;
  });
  let novo: Estado = { ...estado, campo: { ...campo, setores } };
  if (!novos.length) return novo;

  const naHorta = (i: number) => {
    const a = estado.gente!.ajudantes[i]!;
    return a.setor === undefined || campo.setores.find((s) => s.id === a.setor)?.tipo === 'horta';
  };
  for (const funcao of DA_TERRA) {
    const livres = (estado.gente?.ajudantes ?? []).flatMap((a, i) => (a.funcao === funcao && naHorta(i) ? [i] : []));
    const conta = new Map(novos.map((s) => [s.id, 0]));
    const por = (i: number, s: Setor) => {
      conta.set(s.id, conta.get(s.id)! + 1);
      novo = comServico(novo, i, { setor: s.id, area: s.quartos, cultura: s.cultura }, false, em);
    };
    const conhece = (i: number, s: Setor) => {
      const { area } = estado.gente!.ajudantes[i]!;
      return emComum(area, s.quartos) / Math.max(1, area.length);
    };
    const tirar = (s: Setor) => livres.splice(livres.indexOf(livres.reduce((m, i) => (conhece(i, s) > conhece(m, s) ? i : m))), 1)[0]!;
    if (funcao === 'plantar' || funcao === 'colher') {
      for (const s of [...novos].sort((a, b) => b.quartos.length - a.quartos.length)) if (livres.length) por(tirar(s), s);
      while (livres.length) {
        const s = novos.reduce((m, v) => (v.quartos.length / (conta.get(v.id)! + 1) > m.quartos.length / (conta.get(m.id)! + 1) ? v : m));
        por(tirar(s), s);
      }
      continue;
    }
    const servem = funcao === 'trator' ? novos.filter((s) => bonusDoSetor(campo.estradas, s) > 0) : novos;
    for (const i of [...livres]) por(i, (servem.length ? servem : novos).reduce((m, s) => (conhece(i, s) > conhece(i, m) ? s : m)));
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
      // Só deixam de ser da área: o serviço, o chão e a tarefa de agora ficam.
      const ajudantes = estado.gente.ajudantes.map((a) => {
        if (a.setor === undefined || !fora.has(a.setor)) return a;
        const { setor: _, ...resto } = a;
        return resto;
      });
      return { ...solto, gente: { ...estado.gente, ajudantes } };
    }

    case 'juntarSetores': {
      const fica = campo.setores.find((s) => s.id === acao.setor);
      const entra = campo.setores.find((s) => s.id === acao.com);
      if (!fica || !entra || fica === entra || fica.tipo !== entra.tipo) return estado;
      const junto: Setor = { ...fica, quartos: [...new Set([...fica.quartos, ...entra.quartos])] };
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
      const areas = campo.setores.filter((s) => s.tipo !== 'pasto' && s.quartos.length);
      if (!areas.length) return recusar('semArea');
      if (!estado.gente?.ajudantes.some((a) => a.funcao === null)) return recusar('semAjudanteLivre');
      let novo = estado;
      const conta = new Map(areas.flatMap((s) => (s.tipo === 'pomar' ? (['colher'] as const) : (['plantar', 'colher'] as const)).map((f) => [`${s.id}:${f}`, { setor: s, funcao: f as IdFuncao, n: estado.gente!.ajudantes.filter((a) => a.funcao === f && a.setor === s.id).length }])));
      estado.gente.ajudantes.forEach((a, i) => {
        if (a.funcao !== null) return;
        // Primeiro o serviço que ninguém faz; depois, onde há mais terra para cada um.
        const falta = [...conta.values()].reduce((m, v) => (v.setor.quartos.length / v.n > m.setor.quartos.length / m.n || (v.n === 0 && m.n === 0 && v.setor.quartos.length > m.setor.quartos.length) ? v : m));
        falta.n++;
        novo = comServico(novo, i, { funcao: falta.funcao, setor: falta.setor.id, area: falta.setor.quartos, cultura: falta.setor.cultura }, false, acao.em);
      });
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
