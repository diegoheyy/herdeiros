import {
  CULTURAS_NA_ROTACAO,
  OBRAS,
  OBRAS_DA_AGUA,
  tempoDeJogo,
  type ConselhoDoMapa,
  type EnderecoQuadrado,
  type Estado,
  type IdCultura,
  type IdMapa,
  type IdObra,
  type Regras,
  type Setor,
  type SituacaoDaNatureza,
  type SituacaoDaObra,
  type SituacaoDoEstoque,
} from '../contratos';
import { botaoDePreco, linha, moldura, type OpcoesDoPainel } from './compras';
import { el } from './elementos';
import { icone } from './icones';
import { NOME_DA_CULTURA, numero } from './textos';

/**
 * ÁGUA, ENERGIA E SOLO NA TELA (Etapa 7)
 *
 * As obras na Loja, o painel de cada uma, a vista colorida dentro de "Áreas" e a rotação da horta.
 * Quem faz as contas são as regras; aqui só se escreve o que elas dizem.
 */
export interface AcoesDaNatureza {
  /** Escolher o lugar no mapa. `qual`: a que muda de lugar. `canto`: o lugar sugerido. */
  por(obra: IdObra, qual?: number, canto?: EnderecoQuadrado): void;
  vender(id: number): void;
  melhorar(id: number): void;
  /** Quanto volta se vender agora. */
  valorDaVenda(id: number): number;
  mapa(qual: IdMapa): void;
  resolver(conselho: ConselhoDoMapa): void;
  rotacao(setor: number, culturas: readonly IdCultura[]): void;
}

export const NOME_DA_OBRA: Readonly<Record<IdObra, string>> = { poco: 'Poço', caixa: 'Caixa-d\'água', irrigador: 'Irrigador', placa: 'Placa de sol', catavento: 'Cata-vento', bateria: 'Bateria' };
export const ARTIGO_DA_OBRA: Readonly<Record<IdObra, 'o' | 'a'>> = { poco: 'o', caixa: 'a', irrigador: 'o', placa: 'a', catavento: 'o', bateria: 'a' };
const NOME_DO_MAPA: Readonly<Record<IdMapa, string>> = { setores: 'Áreas', agua: 'Água', energia: 'Energia', solo: 'Solo' };
const LEGENDA: Readonly<Record<Exclude<IdMapa, 'setores'>, string>> = {
  agua: 'Verde: irrigado. Laranja: fora do alcance.',
  energia: 'Verde: aproveita tudo. Laranja: perde ou falta.',
  solo: 'De laranja (0%) a verde (solo forte).',
};

export const eObra = (o: string): o is IdObra => (OBRAS as readonly string[]).includes(o);
const daAgua = (tipo: IdObra) => (OBRAS_DA_AGUA as readonly IdObra[]).includes(tipo);
export const porcento = (parte: number) => `${Math.round(parte * 100)}%`;

// ---------------------------------------------------------------- a conta, sem repetir
/**
 * A tela pergunta a cada meio segundo, e a conta percorre obras e hortas: guarda a resposta por um segundo, ou
 * até mudar o que ela lê.
 */
const guardadas = new WeakMap<Regras, { readonly de: readonly unknown[]; readonly em: number; readonly valor: SituacaoDaNatureza | null }>();
export function situacao(regras: Regras, estado: Estado, hora: () => number): SituacaoDaNatureza | null {
  const de = [estado.natureza?.obras, estado.campo, estado.industria?.fabricas, Object.keys(estado.lotes).length, estado.casa, estado.negocio?.licencas, Boolean(estado.negocio)];
  const antes = guardadas.get(regras);
  const agora = performance.now();
  if (antes && agora - antes.em < 950 && antes.de.every((x, i) => x === de[i])) return antes.valor;
  const valor = regras.situacaoDaNatureza(estado, tempoDeJogo(estado.relogio, hora()));
  guardadas.set(regras, { de, em: agora, valor });
  return valor;
}

// ---------------------------------------------------------------- o que cada obra faz
const canteiros = (alcance: number) => (2 * alcance + 1) ** 2;
export function oQueFaz(tipo: IdObra, faz: number): string {
  switch (tipo) {
    case 'poco':
      return `Enche ${numero(faz)} de água por minuto`;
    case 'caixa':
      return `Guarda mais ${numero(faz)} de água`;
    case 'irrigador':
      return `Molha ${numero(canteiros(faz))} canteiros em volta`;
    case 'placa':
    case 'catavento':
      return `Dá ${numero(faz)} de energia por minuto`;
    case 'bateria':
      return `Guarda mais ${numero(faz)} de energia`;
  }
}

/** Por que não aproveita tudo. Descobre tirando uma coisa por vez e vendo se melhora. */
export function motivoDoAproveito(regras: Regras, estado: Estado, tipo: IdObra, canto: EnderecoQuadrado, qual?: number): string {
  if (tipo === 'poco') return 'outro poço perto';
  const agora = regras.previaDaObra(estado, tipo, canto, qual).aproveita;
  const melhora = (sem: Estado) => regras.previaDaObra(sem, tipo, canto, qual).aproveita > agora;
  const causas: string[] = [];
  const { campo, industria, natureza } = estado;
  if (campo?.arvores.length && melhora({ ...estado, campo: { ...campo, arvores: [] } })) causas.push('árvore');
  if (industria?.fabricas.length && melhora({ ...estado, industria: { ...industria, fabricas: [] } })) causas.push('fábrica');
  if (natureza && melhora({ ...estado, natureza: { ...natureza, obras: natureza.obras.filter((o) => o.id === qual) } })) causas.push(tipo === 'catavento' ? 'outro cata-vento' : 'outra obra');
  return causas.length ? `perto de ${causas.join(' e ')}` : 'há muita coisa em volta';
}

export const dependeDoLugar = (tipo: IdObra) => tipo === 'poco' || tipo === 'placa' || tipo === 'catavento';

// ---------------------------------------------------------------- loja
export function linhasDaNatureza(o: OpcoesDoPainel): HTMLElement[] {
  const s = situacao(o.regras, o.estado, o.hora);
  return (s?.ofertas ?? []).map(({ tipo, preco, faz }) => linha(tipo, NOME_DA_OBRA[tipo], oQueFaz(tipo, faz), botaoDePreco(preco, `Comprar ${NOME_DA_OBRA[tipo].toLowerCase()}`, o, () => o.natureza.por(tipo))));
}

// ---------------------------------------------------------------- painel de uma obra
export function estoque(nome: 'Água' | 'Energia', e: SituacaoDoEstoque): string {
  return `${nome}: ${numero(Math.floor(e.tem))} de ${numero(e.cabe)}. Entra ${numero(e.porMinuto)}/min, gasta uns ${numero(e.gastaPorMinuto)}/min.`;
}

const nivelDepois = (s: SituacaoDaObra): string => {
  const { tipo } = s.obra;
  const n = s.obra.nivel + 2;
  if (tipo === 'irrigador') return `Nível ${n}: molha ${numero(canteiros(s.fazDepois))} canteiros`;
  if (tipo === 'caixa' || tipo === 'bateria') return `Nível ${n}: guarda ${numero(s.fazDepois)}`;
  return `Nível ${n}: ${numero(s.fazDepois)} por minuto`;
};

export function painelDaObra(id: number, o: OpcoesDoPainel): HTMLElement | null {
  const s = situacao(o.regras, o.estado, o.hora);
  const daqui = s?.obras.find((x) => x.obra.id === id);
  if (!s || !daqui) return null;
  const { obra, aproveita } = daqui;
  const { tipo } = obra;
  const nome = NOME_DA_OBRA[tipo];
  const partes: HTMLElement[] = [el('p', { class: 'fazendo', id: 'faz-a-obra' }, `${oQueFaz(tipo, daqui.faz)}.`)];
  if (dependeDoLugar(tipo)) {
    const frase = aproveita >= 1 ? 'Aproveita 100%: nada atrapalha.' : `Aproveita ${porcento(aproveita)}: ${motivoDoAproveito(o.regras, o.estado, tipo, obra, obra.id)}.`;
    partes.push(el('p', { class: 'gargalo' + (aproveita < 1 ? ' parado' : ''), id: 'aproveita' }, frase));
  }
  partes.push(el('p', { class: 'salario', id: 'estoque-da-obra' }, daAgua(tipo) ? estoque('Água', s.agua) : estoque('Energia', s.energia)));
  const melhorar = botaoDePreco(daqui.precoDoNivel, `Melhorar ${nome.toLowerCase()}`, o, () => o.natureza.melhorar(id));
  partes.push(
    linha('melhorar', 'Melhorar', nivelDepois(daqui), melhorar),
    el(
      'div',
      { class: 'dupla' },
      el('button', { type: 'button', class: 'trocar', id: 'mudar-obra', 'data-foco': 'mudar-obra', aoClicar: () => o.natureza.por(tipo, id) }, 'Mudar de lugar', el('small', {}, 'de graça')),
      el('button', { type: 'button', class: 'trocar', id: 'vender-obra', 'data-foco': 'vender-obra', aoClicar: () => o.natureza.vender(id) }, 'Vender', el('small', {}, `volta ${numero(o.natureza.valorDaVenda(id))}`)),
    ),
  );
  return moldura(`${nome} · nível ${obra.nivel + 1}`, o, ...partes);
}

// ---------------------------------------------------------------- a vista colorida, dentro de "Áreas"
/** A fileira "Áreas · Água · Energia · Solo"; `null` enquanto não há outro mapa. */
export function fileiraDeMapas(o: OpcoesDoPainel, qual: IdMapa): HTMLElement | null {
  const mapas = situacao(o.regras, o.estado, o.hora)?.mapas ?? [];
  if (!mapas.length) return null;
  return el(
    'div',
    { class: 'mapas', role: 'group', 'aria-label': 'O que mostrar no mapa' },
    ...(['setores', ...mapas] as const).map((m) => el('button', { type: 'button', class: 'mapa', 'data-mapa': m, 'data-foco': `mapa ${m}`, 'aria-pressed': String(m === qual), aoClicar: () => o.natureza.mapa(m) }, NOME_DO_MAPA[m])),
  );
}

/** O pior ponto em uma frase, com o botão que resolve. */
function oQueResolve(qual: Exclude<IdMapa, 'setores'>, c: ConselhoDoMapa, s: SituacaoDaNatureza, o: OpcoesDoPainel): { readonly frase: string; readonly botao: string } {
  if (c.tipo === 'ligarRotacao') {
    const setor = o.estado.campo?.setores.find((x) => x.id === c.setor);
    const cultura = setor ? NOME_DA_CULTURA[setor.cultura].toLowerCase() : 'a mesma';
    return { frase: `Uma horta só planta ${cultura}: o solo não melhora.`, botao: 'Ligar rotação' };
  }
  if (c.tipo === 'mudarObra') {
    const tipo = s.obras.find((x) => x.obra.id === c.obra)?.obra.tipo;
    const frase = tipo === 'poco' ? 'Um poço divide a água com outro e rende menos.' : tipo === 'catavento' ? 'Um cata-vento pega pouco vento.' : 'Uma placa pega sombra e rende menos.';
    return { frase, botao: 'Mudar de lugar' };
  }
  const botao = `Pôr ${NOME_DA_OBRA[c.obra].toLowerCase()} aqui`;
  if (c.obra === 'irrigador') return { frase: 'Tem horta fora do alcance dos irrigadores.', botao };
  if (qual === 'agua') return { frase: s.agua.porMinuto ? 'A água está acabando: falta outro poço.' : 'Falta um poço para ter água.', botao: 'Pôr um poço' };
  return { frase: s.energia.porMinuto ? 'Falta energia para as fábricas.' : 'Com energia, as fábricas rendem 25% a mais.', botao: 'Pôr placa de sol' };
}

export function vistaDoMapa(o: OpcoesDoPainel, qual: Exclude<IdMapa, 'setores'>): HTMLElement[] {
  const s = situacao(o.regras, o.estado, o.hora);
  if (!s) return [];
  const mapa = o.regras.mapaColorido(o.estado, qual);
  const linhas: HTMLElement[] = [el('p', { class: 'legenda', id: 'legenda' }, LEGENDA[qual])];
  if (qual !== 'solo') linhas.push(el('p', { class: 'salario', id: 'estoque-do-mapa' }, estoque(qual === 'agua' ? 'Água' : 'Energia', s[qual])));
  if (!mapa.pior) {
    linhas.push(el('p', { class: 'gargalo', id: 'pior' }, mapa.manchas.length ? 'Está tudo bem por aqui.' : qual === 'energia' ? 'Ainda não há placa, cata-vento nem fábrica.' : 'Faça uma área de horta para ver as cores.'));
    return linhas;
  }
  const { frase, botao } = oQueResolve(qual, mapa.pior.conselho, s, o);
  const conselho = mapa.pior.conselho;
  linhas.push(
    el('p', { class: 'gargalo parado', id: 'pior' }, frase),
    el('button', { type: 'button', class: 'forte', id: 'resolver-mapa', 'data-foco': 'resolver-mapa', aoClicar: () => o.natureza.resolver(conselho) }, botao),
  );
  return linhas;
}

// ---------------------------------------------------------------- rotação da horta
const forcaMedia = (regras: Regras, estado: Estado, { quartos }: Setor): number => (quartos.length ? quartos.reduce((t, q) => t + regras.forcaDoSolo(estado, q), 0) / quartos.length : 0);
const nomes = (culturas: readonly IdCultura[]) => culturas.map((c) => NOME_DA_CULTURA[c]).join(' → ');
export const culturasDaHorta = (o: OpcoesDoPainel): IdCultura[] => [...new Set([...o.regras.casaLibera(o.estado.casa).culturas, ...(o.estado.negocio?.licencas ?? [])])];
export const temRotacao = (o: OpcoesDoPainel): boolean => Boolean(situacao(o.regras, o.estado, o.hora)?.mapas.includes('solo'));

/** No painel da horta: o que está ligado, a força do solo e os botões. */
export function blocoDaRotacao(setor: Setor, o: OpcoesDoPainel, mudar: () => void): HTMLElement[] {
  if (!temRotacao(o)) return [];
  const forca = `Força do solo: +${numero(Math.round(forcaMedia(o.regras, o.estado, setor)))}% na colheita.`;
  const botao = (texto: string, campo: string, aoClicar: () => void, classe = 'trocar') => el('button', { type: 'button', class: classe, 'data-campo': campo, 'data-foco': campo, aoClicar }, texto);
  return [
    el(
      'div',
      { class: 'rotacao' },
      el('p', { id: 'rotacao-ligada' }, setor.rotacao ? `Alternando: ${nomes(setor.rotacao)}` : 'Alternar culturas deixa o solo mais forte.'),
      el('p', { class: 'salario', id: 'forca-do-solo' }, forca),
      el(
        'div',
        { class: 'dupla' },
        botao(setor.rotacao ? 'Mudar culturas' : 'Alternar culturas', 'alternar', mudar, setor.rotacao ? 'trocar' : 'forte'),
        setor.rotacao ? botao('Desligar', 'desligar-rotacao', () => o.natureza.rotacao(setor.id, [])) : null,
      ),
    ),
    ...(setor.rotacao ? [el('p', { class: 'salario parado', id: 'aviso-rotacao' }, 'Tocar numa cultura aqui embaixo desliga a rotação.')] : []),
  ];
}

/** Escolhendo as 2 ou 3 culturas, na ordem do toque. */
export function escolhaDaRotacao(setor: Setor, titulo: string, o: OpcoesDoPainel, escolha: readonly IdCultura[], escolher: (nova: readonly IdCultura[]) => void, sair: () => void): HTMLElement {
  const fichas = culturasDaHorta(o).map((c) => {
    const ordem = escolha.indexOf(c);
    return el(
      'button',
      {
        type: 'button',
        class: 'ficha-de-troca',
        'data-rotacao': c,
        'data-foco': `rotacao ${c}`,
        'aria-pressed': String(ordem >= 0),
        aoClicar: () => escolher(ordem >= 0 ? escolha.filter((x) => x !== c) : escolha.length < CULTURAS_NA_ROTACAO ? [...escolha, c] : escolha),
      },
      icone(c),
      el('span', {}, ordem >= 0 ? `${ordem + 1}. ${NOME_DA_CULTURA[c]}` : NOME_DA_CULTURA[c]),
    );
  });
  const ligar = el('button', { type: 'button', class: 'forte', id: 'ligar-rotacao', 'data-foco': 'ligar-rotacao', aoClicar: () => o.natureza.rotacao(setor.id, escolha) }, 'Ligar rotação');
  ligar.disabled = escolha.length < 2;
  const painel = moldura(
    titulo,
    o,
    el('p', { class: 'pergunta' }, 'Alternar quais? Escolha 2 ou 3, na ordem.'),
    el('div', { class: 'fichas', role: 'group', 'aria-label': 'Culturas' }, ...fichas),
    el('p', { class: 'salario', id: 'ordem' }, escolha.length ? nomes(escolha) : 'Feijão melhora o solo em dobro.'),
  );
  // Os dois botões ficam parados embaixo, à vista mesmo no celular pequeno.
  painel.append(el('div', { class: 'pe' }, el('button', { type: 'button', class: 'trocar', id: 'cancelar-rotacao', 'data-foco': 'cancelar-rotacao', aoClicar: sair }, 'Cancelar'), ligar));
  painel.dataset['aba'] = 'rotacao';
  return painel;
}
