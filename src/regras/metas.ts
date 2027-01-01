import {
  FEITOS,
  METAS_POR_VEZ,
  lotesDoJogador,
  sortear,
  type Acao,
  type Estado,
  type Evento,
  type IdProduto,
  type Meta,
  type Metas,
  type MotivoDaRecusa,
  type SituacaoDasMetas,
  type TempoDeJogo,
  type TipoDeMeta,
} from '../contratos';
import { CRESCER, LOTES_PARA_AS_METAS, MINUTOS_DA_MEDIDA, MINUTOS_DA_META, PARTE_DE_UM_PRODUTO, PREMIO_DA_META, RITMO_CAI_ATE, RITMO_MINIMO } from '../dados';
import { produzindo } from './guardado';
import { precoComum } from './mercado';
import { obraLiberada } from './natureza';

/** METAS DA FAZENDA. Nascem da semente, sem sorteio na hora: o mesmo estado dá sempre as mesmas. */
const META = 42;
const TAMANHOS = ['curta', 'media', 'longa'] as const;
const MINUTO = 60_000;

/** O contador de onde a meta mede. Só os de crescer podem descer, quando se vende alguma coisa. */
function contador(estado: Estado, tipo: TipoDeMeta, produto?: IdProduto): number {
  const { totais, industria, natureza } = estado;
  switch (tipo) {
    case 'produzir':
      return totais?.produzido[produto!] ?? 0;
    case 'vender':
      return totais?.vendido[produto!] ?? 0;
    case 'receber':
      return totais?.recebido ?? 0;
    case 'lotes':
      return lotesDoJogador(estado).length;
    case 'casa':
      return estado.casa;
    case 'fabricas':
      return (industria?.fabricas ?? []).reduce((s, f) => s + 1 + f.nivel, 0);
    case 'obras':
      return (natureza?.obras ?? []).reduce((s, o) => s + 1 + o.nivel, 0);
  }
}

const feitoDe = (estado: Estado, { tipo, produto, base, alvo }: Meta): number => Math.min(alvo, Math.max(0, contador(estado, tipo, produto) - base));

/** Número que se lê de uma vez: dois algarismos e zeros. */
function redondo(n: number): number {
  const casa = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1);
  return Math.max(1, Math.round(n / casa) * casa);
}

type Ideia = Pick<Meta, 'tipo' | 'produto'>;

function ideias(estado: Estado, lugar: number): Ideia[] {
  const faz = [...produzindo(estado)].sort();
  if (lugar === 0) return faz.length ? faz.map((produto) => ({ tipo: 'produzir', produto })) : [{ tipo: 'receber' }];
  if (lugar === 1) return [{ tipo: 'receber' }, ...faz.filter((p) => (FEITOS as readonly string[]).includes(p)).map((produto) => ({ tipo: 'vender' as const, produto }))];
  return [
    { tipo: 'lotes' },
    { tipo: 'casa' },
    ...(estado.industria?.fabricas.length ? [{ tipo: 'fabricas' as const }] : []),
    ...(obraLiberada(estado, 'poco') || estado.natureza?.obras.length ? [{ tipo: 'obras' as const }] : []),
  ];
}

function metaNova(estado: Estado, lugar: number, numero: number, ritmo: number, menos: readonly Ideia[]): Meta {
  const todas = ideias(estado, lugar);
  const novas = todas.filter((i) => !menos.some((m) => m.tipo === i.tipo && m.produto === i.produto));
  const lista = novas.length ? novas : todas;
  const { tipo, produto } = lista[Math.floor(sortear(estado.semente, META, numero) * lista.length)]!;
  const base = contador(estado, tipo, produto);
  const minutos = lugar === 0 ? MINUTOS_DA_META.curta : MINUTOS_DA_META.media;
  const alvo =
    tipo === 'receber' ? ritmo * minutos
    : tipo === 'produzir' || tipo === 'vender' ? (ritmo * minutos * PARTE_DE_UM_PRODUTO) / precoComum(produto!)
    : Math.max(CRESCER[tipo], Math.round(base * CRESCER.parte));
  // Crescer se conta de um em um; o resto, em número redondo.
  const crescer = tipo === 'lotes' || tipo === 'casa' || tipo === 'fabricas' || tipo === 'obras';
  return { numero, tipo, ...(produto && { produto }), alvo: crescer ? alvo : redondo(alvo), base, moedas: redondo(ritmo * PREMIO_DA_META[TAMANHOS[lugar]!]) };
}

/** O ritmo de agora, medido desde a última vez. */
function medir(estado: Estado, metas: Metas, t: TempoDeJogo): Pick<Metas, 'ritmo' | 'medida'> {
  const recebido = estado.totais?.recebido ?? 0;
  const minutos = (t - metas.medida.em) / MINUTO;
  if (minutos < MINUTOS_DA_MEDIDA) return metas;
  return { ritmo: Math.round(Math.max(RITMO_MINIMO, metas.ritmo * RITMO_CAI_ATE, (recebido - metas.medida.recebido) / minutos)), medida: { recebido, em: t } };
}

/** As três primeiras, quando a fazenda chega ao tamanho. */
export function comMetas(estado: Estado, t: TempoDeJogo): Estado {
  if (estado.metas || !estado.negocio || !estado.totais || lotesDoJogador(estado).length < LOTES_PARA_AS_METAS) return estado;
  const { recebido, desde } = estado.totais;
  const minutos = Math.max(MINUTOS_DA_MEDIDA, (estado.relogio.ultimaHora - desde) / MINUTO);
  const ritmo = Math.round(Math.max(RITMO_MINIMO, recebido / minutos));
  const ativas: Meta[] = [];
  for (let i = 0; i < METAS_POR_VEZ; i++) ativas.push(metaNova(estado, i, i, ritmo, ativas));
  return { ...estado, metas: { ativas, feitas: 0, proxima: METAS_POR_VEZ, ritmo, medida: { recebido, em: t } } };
}

/** Avisa a que ficou pronta nesta ação, uma vez só. */
export function avisarMetas(antes: Estado, depois: Estado, eventos: Evento[]): void {
  if (!antes.metas || antes.metas !== depois.metas) return;
  for (const meta of depois.metas.ativas) if (feitoDe(depois, meta) >= meta.alvo && feitoDe(antes, meta) < meta.alvo) eventos.push({ tipo: 'metaPronta', numero: meta.numero });
}

export function executarMetas(
  estado: Estado,
  acao: Extract<Acao, { tipo: 'receberMeta' | 'trocarMeta' }>,
  t: TempoDeJogo,
  eventos: Evento[],
  recusar: (motivo: MotivoDaRecusa) => Estado,
): Estado {
  const { metas } = estado;
  const lugar = metas?.ativas.findIndex((m) => m.numero === acao.numero) ?? -1;
  const meta = metas?.ativas[lugar];
  if (!metas || !meta) return recusar('semMeta');
  const recebe = acao.tipo === 'receberMeta';
  const pronta = feitoDe(estado, meta) >= meta.alvo;
  if (recebe && !pronta) return recusar('metaNaoCumprida');
  // Trocar a que já está pronta jogaria o prêmio fora.
  if (!recebe && pronta) return recusar('metaPronta');
  const medido = medir(estado, metas, t);
  const nova = metaNova(estado, lugar, metas.proxima, medido.ritmo, metas.ativas);
  const feitas = metas.feitas + (recebe ? 1 : 0);
  eventos.push(recebe ? { tipo: 'recebeuMeta', numero: meta.numero, moedas: meta.moedas, feitas } : { tipo: 'trocouMeta', numero: meta.numero });
  return { ...estado, moedas: estado.moedas + (recebe ? meta.moedas : 0), metas: { ativas: metas.ativas.with(lugar, nova), feitas, proxima: metas.proxima + 1, ritmo: medido.ritmo, medida: medido.medida } };
}

export function situacaoDasMetas(estado: Estado): SituacaoDasMetas | null {
  const { metas } = estado;
  return metas ? { metas: metas.ativas.map((meta) => ({ meta, feito: feitoDe(estado, meta), pronta: feitoDe(estado, meta) >= meta.alvo })), feitas: metas.feitas } : null;
}
