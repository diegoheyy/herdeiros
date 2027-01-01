import {
  FABRICAS,
  FEITOS,
  comoTempoDeJogo,
  casasDaFabrica,
  type Cadeia,
  type EnderecoQuadrado,
  type Estado,
  type Fabrica,
  type FichaDaReceita,
  type Fornada,
  type IdFabrica,
  type IdFeito,
  type IdProduto,
  type Industria,
  type MotivoDaFabrica,
  type PassoDaCadeia,
  type Produtos,
  type SituacaoDaFabrica,
  type SituacaoDaIndustria,
} from '../contratos';
import {
  CADEIAS,
  DADOS_DAS_FABRICAS,
  FAMA,
  MOEDAS_POR_FAMA,
  PARTE_DO_NIVEL_DA_FABRICA,
  POR_FORNADA,
  POR_NIVEL_DA_FABRICA,
  POTENCIA_DA_FABRICA,
  RECEITAS,
  RENDE_COM_ENERGIA,
  SEGUNDOS_DA_FORNADA,
} from '../dados';
import { guardadoAgora } from './guardado';
import { precoComum } from './mercado';
import { produtosDoJogador } from './pedidos';
import { somar } from './paiol';

/** FÁBRICAS E MARCA. Contas; quem muda por ordem do jogador é `industria-acoes.ts`. */
export const INDUSTRIA_NOVA: Industria = { fabricas: [], marca: null, fama: 0 };
const DURA = SEGUNDOS_DA_FORNADA * 1000;
/** O que falta num pedido passa na frente de qualquer outra receita. */
const DO_PEDIDO = 1000;

export const eFeito = (p: IdProduto): p is IdFeito => (FEITOS as readonly string[]).includes(p);
export const porVez = (nivel: number): number => POR_FORNADA + POR_NIVEL_DA_FABRICA * nivel;
export const precoDoNivel = ({ tipo, nivel }: Pick<Fabrica, 'tipo' | 'nivel'>): number =>
  Math.round((DADOS_DAS_FABRICAS[tipo].preco * PARTE_DO_NIVEL_DA_FABRICA * (nivel + 1) ** POTENCIA_DA_FABRICA) / 10) * 10;

export const quadradosDasFabricas = (industria: Industria | undefined, menos?: IdFabrica): readonly EnderecoQuadrado[] =>
  (industria?.fabricas ?? []).flatMap((f) => (f.tipo === menos ? [] : casasDaFabrica(f)));

type Paiol = Readonly<Record<string, number>>;

/** Quantas vezes dá para fazer com o que passa da reserva e do que é dos pedidos, e o que se usaria. */
export function daPara(receita: IdFeito, paiol: Paiol, reserva: number, pedidos: Paiol = {}): { vezes: number; usa: { produto: IdProduto; quanto: number }[] } {
  let vezes = Infinity;
  const usa = RECEITAS[receita].usa.map((opcoes) => {
    let melhor = { produto: opcoes[0]![0], quanto: opcoes[0]![1] };
    let quantas = -1;
    for (const [produto, quanto] of opcoes) {
      const n = Math.max(0, Math.floor(((paiol[produto] ?? 0) - Math.max(reserva, pedidos[produto] ?? 0)) / quanto));
      if (n > quantas) [melhor, quantas] = [{ produto, quanto }, n];
    }
    vezes = Math.min(vezes, quantas);
    return melhor;
  });
  return { vezes, usa };
}

/** Quando a próxima fornada termina; as que esperam lugar no paiol não contam. */
export function proximaFornada(industria: Industria | undefined): number {
  let quando = Infinity;
  for (const f of industria?.fabricas ?? []) if (f.fornada && !f.fornada.pronta) quando = Math.min(quando, f.fornada.terminaEm);
  return quando;
}

/**
 * O que terminou vai para o paiol, e quem está parado começa o que der da fila. MEXE em `paiol`. Chamada
 * sempre que o paiol muda ou uma fornada termina: a conta não depende de quando se olha.
 */
export function trabalharNasFabricas(
  industria: Industria,
  paiol: Record<string, number>,
  cabe: number,
  t: number,
  pedidos: Paiol,
  avisar?: (fabrica: IdFabrica, receita: IdFeito, quantidade: number) => void,
  /** Etapa 7: tira a energia de uma fornada que começa, se houver. */
  ligar?: (t: number) => boolean,
): Industria {
  let { fabricas } = industria;
  let cheio = -1;
  for (let mudou = true; mudou; ) {
    mudou = false;
    for (let i = 0; i < fabricas.length; i++) {
      const f = fabricas[i]!;
      if (f.fornada) {
        if (f.fornada.terminaEm > t) continue;
        if (cheio < 0) cheio = somar(paiol);
        const { receita } = f.fornada;
        // A energia rende na hora de sair, uma vez só: o que espera lugar no paiol já está contado.
        const vezes = f.fornada.vezes + (f.fornada.energia && !f.fornada.pronta ? Math.ceil(f.fornada.vezes * RENDE_COM_ENERGIA) : 0);
        const entra = Math.min(vezes, Math.max(0, cabe - cheio));
        if (entra) {
          paiol[receita] = (paiol[receita] ?? 0) + entra;
          cheio += entra;
          avisar?.(f.tipo, receita, entra);
        }
        if (entra < vezes) {
          if (entra || !f.fornada.pronta) fabricas = fabricas.with(i, { ...f, fornada: { ...f.fornada, vezes: vezes - entra, usou: {}, pronta: true } });
          continue;
        }
        fabricas = fabricas.with(i, { ...f, fornada: null });
        mudou = true;
        continue;
      }
      if (f.reserva === null || !f.fila.length) continue;
      const comecou = comecarFornada(f, paiol, t, pedidos, ligar);
      if (!comecou) continue;
      cheio = -1;
      fabricas = fabricas.with(i, comecou);
      mudou = true;
    }
  }
  return fabricas === industria.fabricas ? industria : { ...industria, fabricas };
}

/** O primeiro da fila que der para fazer: o que está sem ingrediente não segura os outros. */
function comecarFornada(f: Fabrica, paiol: Record<string, number>, t: number, pedidos: Paiol, ligar?: (t: number) => boolean): Fabrica | null {
  for (let n = 0; n < f.fila.length; n++) {
    const pedido = f.fila[n]!;
    const { vezes: da, usa } = daPara(pedido.receita, paiol, f.reserva!, pedidos);
    const vezes = Math.min(da, pedido.vezes, porVez(f.nivel));
    if (vezes <= 0) continue;
    const usou: Record<string, number> = {};
    for (const { produto, quanto } of usa) {
      usou[produto] = quanto * vezes;
      paiol[produto]! -= quanto * vezes;
      if (!paiol[produto]) delete paiol[produto];
    }
    const fila = pedido.vezes > vezes ? f.fila.with(n, { ...pedido, vezes: pedido.vezes - vezes }) : f.fila.filter((_, i) => i !== n);
    const fornada: Fornada = { receita: pedido.receita, vezes, usou, terminaEm: comoTempoDeJogo(t + DURA), ...(ligar?.(t) && { energia: true as const }) };
    return { ...f, fila, fornada };
  }
  return null;
}

/** Quanto uma receita soma ao que os ingredientes já valem. */
export const ganhoDaReceita = (receita: IdFeito, usa: readonly { produto: IdProduto; quanto: number }[]): number =>
  RECEITAS[receita].venda - usa.reduce((s, u) => s + precoComum(u.produto) * u.quanto, 0);

/** O que o ajudante poria na fila desta fábrica: o que falta num pedido, ou o que mais rende agora. `null`: já tem serviço, ou não há com quê. */
export function oQueFazer(f: Fabrica, paiol: Paiol, pedidos: Paiol): { receita: IdFeito; vezes: number } | null {
  if (f.reserva === null || f.fornada?.pronta) return null;
  const max = porVez(f.nivel);
  // Já tem o que fazer em seguida.
  if (f.fila.some((p) => daPara(p.receita, paiol, f.reserva!, pedidos).vezes > 0)) return null;
  let melhor: { receita: IdFeito; vezes: number } | null = null;
  let rende = 0;
  for (const receita of DADOS_DAS_FABRICAS[f.tipo].receitas) {
    const { vezes, usa } = daPara(receita, paiol, f.reserva, pedidos);
    const n = Math.min(vezes, max);
    const ganho = n * ganhoDaReceita(receita, usa) * ((pedidos[receita] ?? 0) > (paiol[receita] ?? 0) ? DO_PEDIDO : 1);
    if (n > 0 && ganho > rende) [melhor, rende] = [{ receita, vezes: n }, ganho];
  }
  return melhor;
}

/** O ajudante põe na frente e tira o que ele mesmo tinha posto e não deu. O que o jogador pediu fica. */
export const comServicoNaFila = (f: Fabrica, novo: { receita: IdFeito; vezes: number }): Fabrica => ({
  ...f,
  fila: [{ ...novo, auto: true }, ...f.fila.filter((p) => !p.auto)],
});

// ---------------------------------------------------------------- marca
export const bonusDaFama = (industria: Industria | undefined): number =>
  industria?.marca ? FAMA.passo * Math.log2(1 + industria.fama / FAMA.base) : 0;

/** Por quanto se multiplica o preço deste produto. */
export const fatorDaFama = (industria: Industria | undefined, produto: IdProduto): number => (eFeito(produto) ? 1 + bonusDaFama(industria) : 1);

/** A venda chegou: o que foi feito, com marca, dá fama. */
export function comFama(industria: Industria | undefined, itens: Produtos, avisar?: (quanto: number) => void): Industria | undefined {
  if (!industria?.marca) return industria;
  let valor = 0;
  for (const p of FEITOS) valor += (itens[p] ?? 0) * RECEITAS[p].venda;
  const quanto = Math.round(valor / MOEDAS_POR_FAMA);
  if (!quanto) return industria;
  avisar?.(quanto);
  return { ...industria, fama: industria.fama + quanto };
}

// ---------------------------------------------------------------- o que a tela pergunta
export function motivoDaFabrica(f: Fabrica, paiol: Paiol, pedidos: Paiol = {}): { motivo: MotivoDaFabrica; falta: IdProduto | null } {
  if (f.fornada) return { motivo: f.fornada.pronta ? 'paiolCheio' : 'andando', falta: null };
  if (f.reserva === null) return { motivo: 'escolher', falta: null };
  const primeiro = f.fila[0];
  if (!primeiro) return { motivo: 'semFila', falta: null };
  const { usa } = daPara(primeiro.receita, paiol, f.reserva);
  const falta = usa.find((u) => (paiol[u.produto] ?? 0) - f.reserva! < u.quanto);
  if (falta) return { motivo: 'falta', falta: falta.produto };
  const preso = daPara(primeiro.receita, paiol, f.reserva, pedidos).usa.find((u) => (paiol[u.produto] ?? 0) - Math.max(f.reserva!, pedidos[u.produto] ?? 0) < u.quanto);
  return preso ? { motivo: 'guardado', falta: preso.produto } : { motivo: 'andando', falta: null };
}

/** O primeiro ingrediente que o jogador ainda não sabe produzir, na receita mais perto de dar. */
export function faltaSaber(tipo: IdFabrica, produz: readonly IdProduto[]): IdProduto | null {
  let falta: IdProduto | null = null;
  for (const receita of DADOS_DAS_FABRICAS[tipo].receitas) {
    const f = faltaNaReceita(receita, produz);
    if (!f) return null;
    falta ??= f;
  }
  return falta;
}

export const faltaNaReceita = (receita: IdFeito, produz: readonly IdProduto[]): IdProduto | null =>
  RECEITAS[receita].usa.find((opcoes) => !opcoes.some(([p]) => produz.includes(p)))?.[0]![0] ?? null;

export function situacaoDaIndustria(estado: Estado): SituacaoDaIndustria | null {
  const { industria = INDUSTRIA_NOVA, negocio } = estado;
  if (!negocio) return null;
  const produz = produtosDoJogador(estado);
  const { pedidos } = guardadoAgora(estado, estado.relogio.ultimaHora + estado.relogio.ajuste);
  const tem = new Set(industria.fabricas.map((f) => f.tipo));
  const bonus = bonusDaFama(industria);
  const porcento = Math.floor(bonus * 100 + 1e-9);
  return {
    ofertas: FABRICAS.filter((tipo) => !tem.has(tipo)).map((tipo) => ({ tipo, preco: DADOS_DAS_FABRICAS[tipo].preco, falta: faltaSaber(tipo, produz) })),
    fabricas: industria.fabricas.map((f): SituacaoDaFabrica => ({
      fabrica: f,
      ...motivoDaFabrica(f, negocio.paiol, pedidos),
      precoDoNivel: precoDoNivel(f),
      porVez: porVez(f.nivel),
      porVezDepois: porVez(f.nivel + 1),
      dura: DURA,
    })),
    marca: industria.marca,
    fama: industria.fama,
    bonus: porcento,
    proximo: Math.ceil(FAMA.base * (2 ** ((porcento + 1) / 100 / FAMA.passo) - 1)),
  };
}

export function fichaDaReceita(estado: Estado, receita: IdFeito): FichaDaReceita {
  const paiol = estado.negocio?.paiol ?? {};
  const fabrica = estado.industria?.fabricas.find((f) => f.tipo === RECEITAS[receita].fabrica);
  const { vezes, usa } = daPara(receita, paiol, fabrica?.reserva ?? 0);
  return {
    receita,
    usa: usa.map((u, i) => ({ ...u, tem: paiol[u.produto] ?? 0, outros: RECEITAS[receita].usa[i]!.map(([p]) => p).filter((p) => p !== u.produto) })),
    venda: Math.round(RECEITAS[receita].venda * fatorDaFama(estado.industria, receita)),
    cru: usa.reduce((s, u) => s + precoComum(u.produto) * u.quanto, 0),
    daPara: vezes,
  };
}

/** Cada cadeia que o jogador já pode começar, e onde ela trava: o primeiro passo com problema, a partir da terra. */
export function cadeias(estado: Estado): readonly Cadeia[] {
  const produz = produtosDoJogador(estado);
  const paiol = estado.negocio?.paiol ?? {};
  return CADEIAS.filter(([cru]) => produz.includes(cru)).map(([cru, ...feitos]) => {
    const passos: PassoDaCadeia[] = [{ produto: cru, fabrica: null, tem: paiol[cru] ?? 0, motivo: 'andando' }];
    let trava: number | null = null;
    for (const produto of feitos) {
      const { fabrica: tipo } = RECEITAS[produto];
      const f = estado.industria?.fabricas.find((x) => x.tipo === tipo);
      const n = passos.length;
      let motivo: PassoDaCadeia['motivo'] = 'semFabrica';
      if (f) {
        const seFizesse = daPara(produto, paiol, f.reserva ?? 0);
        const fazendo = f.fornada?.receita === produto || f.fila.some((p) => p.receita === produto);
        const { motivo: dela } = motivoDaFabrica(f, paiol);
        if (dela === 'paiolCheio' || dela === 'escolher') motivo = dela;
        else if (f.fornada?.receita === produto) motivo = 'andando';
        else if (seFizesse.vezes === 0) {
          motivo = 'falta';
          // Falta o que vem do passo de antes: quem trava é ele, e não esta fábrica.
          const falta = seFizesse.usa.find((u) => (paiol[u.produto] ?? 0) - (f.reserva ?? 0) < u.quanto)?.produto;
          if (trava === null && falta === passos[n - 1]!.produto) {
            passos[n - 1] = { ...passos[n - 1]!, motivo: passos[n - 1]!.motivo === 'andando' ? 'pouco' : passos[n - 1]!.motivo };
            trava = n - 1;
          }
        } else motivo = fazendo ? 'andando' : 'semFila';
      }
      passos.push({ produto, fabrica: tipo, tem: paiol[produto] ?? 0, motivo });
      if (motivo !== 'andando') trava ??= n;
    }
    return { passos, trava };
  });
}
