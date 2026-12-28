import {
  CORES_DE_SETOR,
  LADO_DO_QUARTO,
  lotesDoJogador,
  abrirChave,
  comoTempoDeJogo,
  eEstrada,
  QUINTAL_PADRAO,
  indiceNoLote,
  limparNome,
  quadradoDoQuarto,
  tempoDeJogo,
  type Acao,
  type Ajudante,
  type Campo,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type IdFuncao,
  type IdLugar,
  type MotivoDaRecusa,
  type PreviaDaEstrada,
  type Setor,
  type SituacaoDoCampo,
} from '../contratos';
import {
  CRIACAO,
  LOTES_PARA_A_ESTRADA,
  DADOS_DAS_ARVORES,
  DADOS_DAS_CULTURAS,
  POTENCIA,
  PRECO_DA_CARRETA,
  PRECO_DA_ESTERQUEIRA,
  PRECO_DA_ESTRADA,
  PRECO_DO_NIVEL_DA_CARRETA,
  PRECO_DO_NIVEL_DO_LUGAR,
  PRECO_DO_NIVEL_DO_TRATOR,
  PRECO_DO_TRATOR,
  SEGUNDOS_DE_CHEGADA,
  SUCATA,
} from '../dados';
import { curtir, quartoServe } from './bichos';
import { arvoreEm, bonusDoSetor, casasDaArvore, chaveDoQuadrado, corNova, ocupadosPorObra, ligacao, loteDe, proximoId, quartoDe, ruasSoltas } from './campo';
import { reservaCheia } from './gente';
import { culturasLiberadas } from './niveis';
import { eDoJogador } from './precos';
import { Rascunho } from './rascunho';

export type AcaoDoCampo = Extract<
  Acao,
  {
    tipo:
      | 'criarSetor' | 'mudarSetor' | 'ajudanteNoSetor' | 'escolherNoSetor' | 'abrirEstrada' | 'tirarEstrada' | 'plantarArvore' | 'arrancarArvore'
      | 'comprarTrator' | 'melhorarTrator' | 'comprarCarreta' | 'melhorarCarreta' | 'melhorarLugar' | 'porOutroLugar' | 'melhorarEsterqueira';
  }
>;

const porPotencia = (base: number, n: number, potencia: number) => Math.round((base * (n + 1) ** potencia) / 10) * 10;
const DA_TERRA: readonly IdFuncao[] = ['limpar', 'plantar', 'colher', 'trator'];

const outros = (estado: Estado, lugar: IdLugar) => (estado.bichos?.mais ?? []).filter((m) => m.lugar === lugar);

export const tratoresLivres = ({ campo, gente }: Estado): number =>
  (campo?.tratores.length ?? 0) - (gente?.ajudantes.filter((a) => a.funcao === 'trator').length ?? 0);

export function situacaoDoCampo(estado: Estado): SituacaoDoCampo | null {
  const { campo, bichos } = estado;
  if (!campo) return null;
  const doLugar = (lugar: IdLugar) => (bichos?.lugares[lugar] ? porPotencia(PRECO_DO_NIVEL_DO_LUGAR, bichos.niveis?.[lugar] ?? 0, POTENCIA.nivel) : null);
  const outro = (lugar: IdLugar) =>
    bichos?.lugares[lugar] ? porPotencia(CRIACAO[lugar === 'curral' ? 'vaca' : 'porco'].precoDoLugar * 4, outros(estado, lugar).length, POTENCIA.extra) : null;
  return {
    precoDoTrator: porPotencia(PRECO_DO_TRATOR, campo.tratores.length, POTENCIA.veiculo),
    precoDoNivelDoTrator: campo.tratores.map((n) => porPotencia(PRECO_DO_NIVEL_DO_TRATOR, n, POTENCIA.nivel)),
    precoDaCarreta: campo.carreta === null ? PRECO_DA_CARRETA : null,
    precoDoNivelDaCarreta: campo.carreta === null ? null : porPotencia(PRECO_DO_NIVEL_DA_CARRETA, campo.carreta, POTENCIA.nivel),
    temEstrada: ligacao(campo.estradas).passos.size > 0,
    tratoresLivres: tratoresLivres(estado),
    precoDoNivelDoLugar: { curral: doLugar('curral'), chiqueiro: doLugar('chiqueiro') },
    precoDoNivelDosOutros: (bichos?.mais ?? []).map((m) => porPotencia(PRECO_DO_NIVEL_DO_LUGAR, m.nivel, POTENCIA.nivel)),
    precoDeOutroLugar: { curral: outro('curral'), chiqueiro: outro('chiqueiro') },
    precoDaEsterqueira: bichos?.licencas.some((l) => l !== 'abelha') ? porPotencia(PRECO_DA_ESTERQUEIRA, bichos.esterqueira ?? 0, POTENCIA.nivel) : null,
  };
}

/** Onde cabe estrada: terra do jogador sem bicho, árvore nem outra estrada. Planta sai, com a semente de volta. */
function serveParaEstrada(estado: Estado, q: EnderecoQuadrado, ocupadas: ReadonlySet<string>): boolean {
  return eDoJogador(estado, q) && !ocupadas.has(chaveDoQuadrado(q));
}

export function previaDaEstrada(estado: Estado, alvos: readonly EnderecoQuadrado[]): PreviaDaEstrada {
  const campo = estado.campo;
  const ocupadas = ocupadosPorObra(estado);
  const novos = new Map<string, EnderecoQuadrado>();
  let plantas = 0;
  for (const q of alvos) {
    if (!campo || novos.has(chaveDoQuadrado(q)) || !serveParaEstrada(estado, q, ocupadas)) continue;
    novos.set(chaveDoQuadrado(q), q);
    if (estado.lotes[loteDe(q)]!.quadrados[indiceNoLote(q)]!.planta) plantas++;
  }
  const depois = [...(campo?.estradas ?? []), ...novos.keys()];
  return {
    quadrados: [...novos.values()],
    custo: novos.size * PRECO_DA_ESTRADA,
    plantas,
    setores: (campo?.setores ?? []).map((s) => ({ id: s.id, antes: bonusDoSetor(campo!.estradas, s), depois: bonusDoSetor(depois, s) })),
    soltos: ruasSoltas(depois).filter((e) => novos.has(e)).length,
  };
}

/** Um quarto onde dá para ter setor: de um lote do jogador (e comprado, no primeiro lote), fora do quintal da casa. */
export const quartoDoJogador = (estado: Estado, quarto: ChaveQuarto): boolean => {
  const { x, y, q } = abrirChave(quarto);
  return !!estado.lotes[`${x},${y}`]?.dono && !QUINTAL_PADRAO.includes(quarto) && (x !== 0 || y !== 0 || !!estado.quartos[q]);
};

/** Muda o serviço: larga o que fazia e recomeça na hora. */
export function comServico(estado: Estado, ajudante: number, mudou: Partial<Ajudante>, semSetor: boolean, em: number): Estado {
  const gente = estado.gente!;
  const quem = gente.ajudantes[ajudante]!;
  const chegou = quem.contratadoEm + SEGUNDOS_DE_CHEGADA * 1000;
  const { setor: _, ...resto } = quem;
  const novo: Ajudante = { ...(semSetor ? resto : quem), ...mudou, tarefa: null, cursor: 0, terminaEm: comoTempoDeJogo(Math.max(tempoDeJogo(estado.relogio, em), chegou)) };
  return { ...estado, gente: { ...gente, ajudantes: gente.ajudantes.with(ajudante, novo) } };
}

/** Os setores mudaram: quem está em cada um acompanha a área; setor vazio acaba. */
export function comSetores(estado: Estado, setores: readonly Setor[], em: number): Estado {
  const vivos = setores.filter((s) => s.quartos.length);
  let novo: Estado = { ...estado, campo: { ...estado.campo!, setores: vivos } };
  (estado.gente?.ajudantes ?? []).forEach((a, i) => {
    if (a.setor === undefined) return;
    const setor = vivos.find((s) => s.id === a.setor);
    if (!setor) novo = comServico(novo, i, { funcao: null, area: [] }, true, em);
    else if (setor.quartos !== a.area && setor.quartos.join() !== a.area.join()) novo = comServico(novo, i, { area: setor.quartos }, false, em);
  });
  return novo;
}

export function executarCampo(estado: Estado, acao: AcaoDoCampo, eventos: Evento[], recusar: (motivo: MotivoDaRecusa) => Estado): Estado {
  const campo = estado.campo;
  if (!campo) return recusar('licencaNaoOferecida');
  const com = (mudou: Partial<Campo>, moedas = estado.moedas): Estado => ({ ...estado, moedas, campo: { ...campo, ...mudou } });
  const paga = (custo: number) => estado.moedas - reservaCheia(estado) >= custo;

  switch (acao.tipo) {
    case 'criarSetor': {
      const quartos = [...new Set(acao.quartos)].filter((q) => quartoDoJogador(estado, q));
      if (!quartos.length) return recusar('loteDeOutro');
      const id = proximoId(campo.setores);
      const cultura = acao.cultura ?? 'alface';
      const limpos = campo.setores.map((s) => (s.quartos.some((q) => quartos.includes(q)) ? { ...s, quartos: s.quartos.filter((q) => !quartos.includes(q)) } : s));
      return comSetores(estado, [...limpos, { id, tipo: acao.setor, nome: '', cor: corNova(id), quartos, cultura }], acao.em);
    }

    case 'mudarSetor': {
      const atual = campo.setores.find((s) => s.id === acao.setor);
      if (!atual) return estado;
      if (acao.cultura && !culturasLiberadas(estado).includes(acao.cultura)) return recusar('culturaNaoLiberada');
      const quartos = acao.quartos ? [...new Set(acao.quartos)].filter((q) => quartoDoJogador(estado, q)) : atual.quartos;
      const novo: Setor = {
        ...atual,
        quartos,
        nome: acao.nome === undefined ? atual.nome : limparNome(acao.nome),
        cor: acao.cor === undefined ? atual.cor : acao.cor % CORES_DE_SETOR,
        cultura: acao.cultura ?? atual.cultura,
      };
      const setores = campo.setores.map((s) =>
        s.id === atual.id ? novo : acao.quartos && s.quartos.some((q) => quartos.includes(q)) ? { ...s, quartos: s.quartos.filter((q) => !quartos.includes(q)) } : s,
      );
      let mudado = comSetores(estado, setores, acao.em);
      if (acao.cultura) {
        (mudado.gente?.ajudantes ?? []).forEach((a, i) => {
          if (a.setor === atual.id && a.cultura !== acao.cultura) mudado = comServico(mudado, i, { cultura: acao.cultura! }, false, acao.em);
        });
      }
      return mudado;
    }

    case 'ajudanteNoSetor': {
      const setor = campo.setores.find((s) => s.id === acao.setor);
      const gente = estado.gente?.ajudantes ?? [];
      if (!setor || !DA_TERRA.includes(acao.funcao)) return estado;
      if (acao.muda < 0) {
        const qual = gente.findLastIndex((a) => a.setor === setor.id && a.funcao === acao.funcao);
        return qual < 0 ? estado : comServico(estado, qual, { funcao: null, area: [] }, true, acao.em);
      }
      if (acao.funcao === 'trator') {
        if (tratoresLivres(estado) <= 0) return recusar('semTratorLivre');
        if (!bonusDoSetor(campo.estradas, setor)) return recusar('semEstrada');
      }
      const livre = gente.findIndex((a) => a.funcao === null);
      if (livre < 0) return recusar('semAjudanteLivre');
      return comServico(estado, livre, { funcao: acao.funcao, setor: setor.id, area: setor.quartos, cultura: setor.cultura }, false, acao.em);
    }

    case 'escolherNoSetor': {
      const setor = campo.setores.find((s) => s.id === acao.setor);
      if (!setor || setor.tipo === 'pasto') return estado;
      // Conta quem já cobre estes quartos, mesmo de outro setor, e só mexe no que falta: nunca tira o único que faz um serviço.
      const cobre = (a: Ajudante) => a.setor === setor.id || a.area.some((q) => setor.quartos.includes(q));
      const sujo = setor.tipo === 'horta' && setor.quartos.some((quarto) => {
        const { x, y } = abrirChave(quarto);
        return Array.from({ length: LADO_DO_QUARTO ** 2 }, (_, i) => estado.lotes[`${x},${y}`]?.quadrados[indiceNoLote(quadradoDoQuarto(quarto, i))]).some((q) => q && (q.chao !== 'preparado' || q.tralha));
      });
      const quer: IdFuncao[] = setor.tipo === 'pomar' ? ['colher'] : ['colher', 'plantar', ...(sujo ? (['limpar'] as const) : [])];
      const dobro = setor.tipo === 'horta' && setor.quartos.length > 2;
      let novo = estado;
      let mudou = false;
      const por = (i: number, funcao: IdFuncao) => {
        novo = comServico(novo, i, { funcao, setor: setor.id, area: setor.quartos, cultura: setor.cultura }, false, acao.em);
        mudou = true;
      };
      const quantos = (funcao: IdFuncao) => (novo.gente?.ajudantes ?? []).filter((a) => cobre(a) && (a.funcao === funcao || a.funcao === 'trator')).length;
      const livre = () => (novo.gente?.ajudantes ?? []).findIndex((a) => a.funcao === null);
      for (const funcao of [...quer, ...(dobro ? (['colher', 'plantar'] as const) : [])]) {
        const precisa = quer.includes(funcao) && !quantos(funcao) ? 1 : dobro && quantos(funcao) < 2 ? 1 : 0;
        if (!precisa) continue;
        let i = livre();
        // Sem parado: troca um dos dois do próprio setor que fazem a mesma coisa.
        if (i < 0) i = (novo.gente?.ajudantes ?? []).findIndex((a) => a.setor === setor.id && a.funcao !== null && a.funcao !== funcao && a.funcao !== 'trator' && quantos(a.funcao) > 1);
        if (i >= 0) por(i, funcao);
      }
      return mudou ? novo : recusar('semAjudanteLivre');
    }

    case 'abrirEstrada': {
      if (!campo.estradas.length && lotesDoJogador(estado).length < LOTES_PARA_A_ESTRADA) return recusar('faltaLote');
      const previa = previaDaEstrada(estado, acao.alvos);
      if (!previa.quadrados.length) return estado;
      const rascunho = new Rascunho(estado);
      const abertos: EnderecoQuadrado[] = [];
      let moedas = estado.moedas;
      const sementes: Record<string, number> = { ...estado.sementes };
      for (const q of previa.quadrados) {
        if (moedas - reservaCheia(estado) < PRECO_DA_ESTRADA) break;
        const quadrado = rascunho.ler(q)!;
        if (quadrado.planta) moedas += DADOS_DAS_CULTURAS[quadrado.planta.cultura].semente;
        if (quadrado.tralha) moedas += SUCATA[quadrado.tralha.tipo];
        moedas -= PRECO_DA_ESTRADA;
        rascunho.gravar(q, { chao: 'limpo', tralha: null, planta: null });
        abertos.push(q);
      }
      if (!abertos.length) return recusar('faltaDinheiro');
      eventos.push({ tipo: 'abriuEstrada', quadrados: abertos, custo: abertos.length * PRECO_DA_ESTRADA });
      return { ...estado, lotes: rascunho.pronto().lotes, moedas, sementes, campo: { ...campo, estradas: [...campo.estradas, ...abertos.map(chaveDoQuadrado)] } };
    }

    case 'tirarEstrada': {
      const fora = new Set(acao.alvos.map(chaveDoQuadrado));
      const tirados = campo.estradas.filter((e) => fora.has(e));
      if (!tirados.length) return estado;
      const moedas = Math.floor((tirados.length * PRECO_DA_ESTRADA) / 2);
      eventos.push({ tipo: 'tirouEstrada', quadrados: acao.alvos.filter((q) => tirados.includes(chaveDoQuadrado(q))), moedas });
      return com({ estradas: campo.estradas.filter((e) => !fora.has(e)) }, estado.moedas + moedas);
    }

    case 'plantarArvore': {
      const { x, y } = acao.quadrado;
      if (!podeArvore(estado, acao.quadrado)) return recusar('lugarOcupado');
      const { muda, crescer } = DADOS_DAS_ARVORES[acao.arvore];
      if (!paga(muda)) return recusar('faltaDinheiro');
      const agora = tempoDeJogo(estado.relogio, acao.em);
      const rascunho = new Rascunho(estado);
      for (const c of casasDaArvore(acao.quadrado)) rascunho.gravar(c, { chao: 'limpo', tralha: null, planta: null });
      eventos.push({ tipo: 'plantouArvore', arvore: acao.arvore, onde: acao.quadrado, custo: muda });
      const arvore = { tipo: acao.arvore, x, y, plantadaEm: agora, prontaEm: comoTempoDeJogo(agora + crescer * 1000) };
      return { ...com({ arvores: [...campo.arvores, arvore] }, estado.moedas - muda), lotes: rascunho.pronto().lotes };
    }

    case 'arrancarArvore': {
      const qual = arvoreEm(campo.arvores, acao.quadrado);
      if (qual < 0) return estado;
      const { tipo, x, y } = campo.arvores[qual]!;
      const moedas = Math.floor(DADOS_DAS_ARVORES[tipo].muda / 2);
      eventos.push({ tipo: 'arrancouArvore', onde: { x, y }, moedas });
      return com({ arvores: campo.arvores.filter((_, i) => i !== qual) }, estado.moedas + moedas);
    }

    case 'comprarTrator': {
      if (!ligacao(campo.estradas).passos.size) return recusar('semEstrada');
      const custo = situacaoDoCampo(estado)!.precoDoTrator;
      if (!paga(custo)) return recusar('faltaDinheiro');
      eventos.push({ tipo: 'comprouVeiculo', veiculo: 'trator', nivel: 0, custo });
      return com({ tratores: [...campo.tratores, 0] }, estado.moedas - custo);
    }

    case 'melhorarTrator': {
      const custo = situacaoDoCampo(estado)!.precoDoNivelDoTrator[acao.trator];
      if (custo === undefined) return recusar('semVeiculo');
      if (!paga(custo)) return recusar('faltaDinheiro');
      const nivel = campo.tratores[acao.trator]! + 1;
      eventos.push({ tipo: 'comprouVeiculo', veiculo: 'trator', nivel, custo });
      return com({ tratores: campo.tratores.with(acao.trator, nivel) }, estado.moedas - custo);
    }

    case 'comprarCarreta':
    case 'melhorarCarreta': {
      const s = situacaoDoCampo(estado)!;
      const nova = acao.tipo === 'comprarCarreta';
      const custo = nova ? s.precoDaCarreta : s.precoDoNivelDaCarreta;
      if (custo === null) return recusar(nova ? 'melhoriaNoMaximo' : 'semVeiculo');
      if (nova && !s.temEstrada) return recusar('semEstrada');
      if (!paga(custo)) return recusar('faltaDinheiro');
      const nivel = nova ? 0 : campo.carreta! + 1;
      eventos.push({ tipo: 'comprouVeiculo', veiculo: 'carreta', nivel, custo });
      return com({ carreta: nivel }, estado.moedas - custo);
    }

    case 'melhorarLugar': {
      const b = estado.bichos;
      const { lugar, outro } = acao;
      if (!b?.lugares[lugar]) return recusar('licencaNaoOferecida');
      const qual = outro === undefined ? null : b.mais?.[outro];
      if (outro !== undefined && qual?.lugar !== lugar) return estado;
      const nivel = qual ? qual.nivel : (b.niveis?.[lugar] ?? 0);
      const custo = porPotencia(PRECO_DO_NIVEL_DO_LUGAR, nivel, POTENCIA.nivel);
      if (!paga(custo)) return recusar('faltaDinheiro');
      eventos.push({ tipo: 'melhorouLugar', lugar, nivel: nivel + 1, custo });
      const mudou = qual ? { mais: b.mais!.with(outro!, { ...qual, nivel: nivel + 1 }) } : { niveis: { ...b.niveis, [lugar]: nivel + 1 } };
      return { ...estado, moedas: estado.moedas - custo, bichos: { ...b, ...mudou } };
    }

    case 'porOutroLugar': {
      const b = estado.bichos;
      const { lugar, quarto } = acao;
      const custo = situacaoDoCampo(estado)!.precoDeOutroLugar[lugar];
      if (!b || custo === null) return recusar('licencaNaoOferecida');
      if (b.lugares[lugar] === quarto || !quartoServe(estado, quarto, lugar, (q) => eDoJogador(estado, q))) return recusar('lugarOcupado');
      if (!paga(custo)) return recusar('faltaDinheiro');
      const casas = Array.from({ length: LADO_DO_QUARTO ** 2 }, (_, i) => quadradoDoQuarto(quarto, i));
      const rascunho = new Rascunho(estado);
      for (const c of casas) rascunho.gravar(c, { chao: 'limpo', tralha: null, planta: null });
      eventos.push({ tipo: 'pos', lugar, onde: casas[0]!, custo, mudou: false });
      return { ...estado, moedas: estado.moedas - custo, lotes: rascunho.pronto().lotes, bichos: { ...b, mais: [...(b.mais ?? []), { lugar, quarto, nivel: 0 }] } };
    }

    case 'melhorarEsterqueira': {
      const custo = situacaoDoCampo(estado)!.precoDaEsterqueira;
      if (custo === null) return recusar('licencaNaoOferecida');
      if (!paga(custo)) return recusar('faltaDinheiro');
      const b = curtir(estado.bichos!, tempoDeJogo(estado.relogio, acao.em));
      const nivel = (b.esterqueira ?? 0) + 1;
      eventos.push({ tipo: 'melhorouLugar', lugar: 'esterqueira', nivel, custo });
      return { ...estado, moedas: estado.moedas - custo, bichos: { ...b, esterqueira: nivel } };
    }
  }
}

/** Cabe uma árvore 2 x 2 com o canto aqui: num quarto só, do jogador, sem planta nem outra coisa. */
export function podeArvore(estado: Estado, q: EnderecoQuadrado): boolean {
  const casas = casasDaArvore(q);
  const fora = ocupadosPorObra(estado);
  return casas.every((c) => quartoDe(c) === quartoDe(q) && eDoJogador(estado, c) && !eEstrada(c) && !fora.has(chaveDoQuadrado(c)) && !estado.lotes[loteDe(c)]!.quadrados[indiceNoLote(c)]!.planta);
}
