import {
  LOTE_DA_SEDE,
  QUADRADOS_NO_LOTE,
  mesmoLugar,
  eEstrada,
  quadradoDoIndice,
  cantoDoQuarto,
  LADO_DO_QUARTO,
  type EnderecoLote,
  type EnderecoQuadrado,
  type IdBicho,
  type IdFabrica,
  type IdCriacao,
  type IdCultura,
  type IdFuncao,
  type IdMapa,
  type IdProduto,
  type Estado,
  type IdMelhoria,
  type IdQuarto,
  type Regras,
  DETALHES_DA_CASA,
  NIVEL_DO_CAMINHAO,
  NIVEL_DO_SOBRADO,
} from '../contratos';
import { CESTO_DO_CAMINHAO, SEGUNDOS_DO_CAMINHAO, bonusDaCasa, vagasDaCasa } from '../dados';
import { painelDaArvore, painelDasAreas, painelDosPredios, painelDoSetorNaTela, painelDoTrator, type AcoesDoCampo } from './campo';
import { el } from './elementos';
import { painelDoBicho, type Posto } from './bichos';
import { painelDoAjudante } from './gente';
import { icone, type NomeDoIcone } from './icones';
import { painelDaFabrica, painelDaMarca, painelDaProducao, type AcoesDaIndustria } from './industria';
import { painelDasMetas, type AcoesDasMetas } from './metas';
import { painelDaObra, fileiraDeMapas, vistaDoMapa, type AcoesDaNatureza } from './natureza';
import { comAbasDaFazenda, painelDaGente, painelDaLoja, painelDaProducaoDaFazenda, type Aba, type EscolhaDeGente, type Parte } from './menus';
import { painelDoPaiol, painelDosPedidos } from './negocio';
import { DETALHES, nomeDaCasa, NOME_DA_CULTURA, faltaParaComprar, moedas, numero } from './textos';

/**
 * COMPRAS
 *
 * O painel pequeno que aparece acima das ferramentas, com o mapa à vista. Só monta o HTML: quem abre,
 * fecha e manda a ação é `index.ts`.
 */
export type Assunto =
  /** A Loja. */
  | { readonly tipo: 'melhorias' }
  | ({ readonly tipo: 'gente' } & EscolhaDeGente)
  /** A aba "Produção" de "Minha fazenda". */
  | { readonly tipo: 'cuidar' }
  /** A aba "Metas": as três metas e o que já se produziu e vendeu. */
  | { readonly tipo: 'totais' }
  | { readonly tipo: 'predios' }
  | { readonly tipo: 'lote'; readonly lote: EnderecoLote }
  | { readonly tipo: 'quarto'; readonly quarto: IdQuarto }
  | { readonly tipo: 'pedidos' }
  | { readonly tipo: 'paiol' }
  | { readonly tipo: 'ajudante'; readonly ajudante: number }
  | { readonly tipo: 'galinheiro' }
  /** `mapa`: a vista colorida escolhida (Etapa 7). */
  | { readonly tipo: 'areas'; readonly mapa?: IdMapa }
  | { readonly tipo: 'obra'; readonly obra: number }
  /** `modo`: escolhendo com qual área juntar, quem trazer para esta, ou as culturas da rotação (`escolha`). */
  | { readonly tipo: 'setor'; readonly setor: number; readonly modo?: 'juntar' | 'trazer' | 'rotacao'; readonly escolha?: readonly IdCultura[] }
  | { readonly tipo: 'trator'; readonly trator: number }
  | { readonly tipo: 'fabrica'; readonly fabrica: IdFabrica }
  | { readonly tipo: 'marca' }
  | { readonly tipo: 'producao' }
  | { readonly tipo: 'arvore'; readonly quadrado: EnderecoQuadrado }
  | { readonly tipo: 'bicho'; readonly posto: Posto; readonly quadrado: EnderecoQuadrado };

export type { Aba };

export interface OpcoesDoPainel {
  readonly regras: Regras;
  readonly estado: Estado;
  /** O assunto aberto na Loja; `null` é a lista de assuntos. */
  readonly aba: Aba | null;
  aoTrocarAba(aba: Aba | null): void;
  aoTrocarMenu(menu: 'loja' | 'fazenda'): void;
  aoTrocarParte(parte: Parte): void;
  aoEscolherGente(escolha: EscolhaDeGente): void;
  aoMudarVarios(quem: readonly number[], mudanca: { readonly funcao: IdFuncao } | { readonly setor: number }): void;
  aoVerPaiol(): void;
  aoFechar(): void;
  /** Volta ao painel de onde este se abriu; ausente, não há. */
  readonly aoVoltar?: (() => void) | undefined;
  aoComprarLote(lote: EnderecoLote): void;
  aoComprarMelhoria(melhoria: IdMelhoria): void;
  aoFaltar(quanto: number): void;
  aoComprarQuarto(quarto: IdQuarto): void;
  aoMelhorarCasa(): void;
  aoComprarGalinha(): void;
  aoArrumarGalinheiro(): void;
  hora(): number;
  aoAvisar(texto: string): void;
  aoGuardar(): void;
  aoPegar(produto: IdProduto): void;
  aoMelhorarPaiol(): void;
  aoEntregar(vaga: number): void;
  aoTrocar(vaga: number): void;
  aoComprarLicenca(cultura: IdCultura): void;
  aoContratar(): void;
  aoAlojar(): void;
  aoVerAjudante(ajudante: number): void;
  aoVerGente(): void;
  aoDarFuncao(ajudante: number, funcao: IdFuncao, cultura?: IdCultura): void;
  aoPintar(ajudante: number): void;
  aoRenomear(ajudante: number): void;
  aoLimitar(ajudante: number, vendeAcimaDe: number): void;
  aoAcelerar(ajudante: number): void;
  aoDeixarAdubar(ajudante: number, aduba: boolean): void;
  aoComprarLicencaDeBicho(bicho: IdBicho): void;
  /** `qual`: a caixa, ou a posição do curral a mais, que muda de lugar; 'outro': um a mais. */
  aoPor(posto: Posto, qual?: number | 'outro'): void;
  aoCuidar(posto: Posto, quadrado?: EnderecoQuadrado): void;
  aoVenderLugar(posto: Posto, qual?: number): void;
  aoReservar(bicho: IdCriacao, reserva: number | null): void;
  aoComprarBicho(bicho: IdCriacao): void;
  aoRecolher(): void;
  readonly campo: AcoesDoCampo;
  readonly industria: AcoesDaIndustria;
  readonly natureza: AcoesDaNatureza;
  readonly metas: AcoesDasMetas;
}

/** Por que este lote não pode ser comprado agora. `null` se pode. */
export function impedimentoDoLote(regras: Regras, estado: Estado, lote: EnderecoLote): string | null {
  if (mesmoLugar(lote, LOTE_DA_SEDE)) return 'Aqui é a sua casa';
  return regras.precoDoLote(estado, lote) === null ? 'Este lote ainda não encosta no seu' : null;
}

/** `null` quando não há mais o que comprar ali, e o painel deve fechar. */
export function montarPainel(assunto: Assunto, o: OpcoesDoPainel): HTMLElement | null {
  if (assunto.tipo === 'setor') return painelDoSetorNaTela(assunto.setor, o, assunto.modo, assunto.escolha);
  if (assunto.tipo === 'obra') return painelDaObra(assunto.obra, o);
  if (assunto.tipo === 'trator') return painelDoTrator(assunto.trator, o);
  if (assunto.tipo === 'areas') {
    const mapa = assunto.mapa ?? 'setores';
    // Com uma vista colorida o painel fica curto: quem fala é o mapa.
    const areas = mapa === 'setores' ? painelDasAreas(o) : moldura('Áreas', o, ...vistaDoMapa(o, mapa));
    const fileira = areas && fileiraDeMapas(o, mapa);
    if (fileira) areas!.querySelector('.rolagem')!.prepend(fileira);
    return areas && comAbasDaFazenda(areas, 'areas', o);
  }
  if (assunto.tipo === 'gente') return painelDaGente(assunto, o);
  if (assunto.tipo === 'cuidar') return painelDaProducaoDaFazenda(o);
  if (assunto.tipo === 'totais') {
    const metas = painelDasMetas(o);
    return metas && comAbasDaFazenda(metas, 'totais', o);
  }
  if (assunto.tipo === 'predios') return painelDosPredios(o);
  if (assunto.tipo === 'arvore') return painelDaArvore(assunto.quadrado, o);
  if (assunto.tipo === 'fabrica') return painelDaFabrica(assunto.fabrica, o);
  if (assunto.tipo === 'marca') return painelDaMarca(o);
  if (assunto.tipo === 'producao') return painelDaProducao(o);
  if (assunto.tipo === 'galinheiro') return painelDoGalinheiro(o);
  if (assunto.tipo === 'quarto') return painelDoQuarto(assunto.quarto, o);
  if (assunto.tipo === 'pedidos') {
    const pedidos = painelDosPedidos(o);
    return pedidos && comAbasDaFazenda(pedidos, 'pedidos', o);
  }
  if (assunto.tipo === 'paiol') return painelDoPaiol(o);
  if (assunto.tipo === 'ajudante') return painelDoAjudante(assunto.ajudante, o);
  if (assunto.tipo === 'bicho') {
    const quarto = assunto.posto === 'colmeia' ? assunto.quadrado : null;
    return painelDoBicho(assunto.posto, quarto ?? assunto.quadrado, o);
  }
  return assunto.tipo === 'lote' ? painelDoLote(assunto.lote, o) : painelDaLoja(o, linhasDaFazenda(o));
}

/** Um toque sem querer não conserta nada: pergunta antes. */
function painelDoGalinheiro(o: OpcoesDoPainel): HTMLElement | null {
  if (o.estado.galinheiro.arrumado) return null;
  const botao = el('button', { type: 'button', class: 'forte', id: 'arrumar-galinheiro', 'data-foco': 'arrumar', aoClicar: o.aoArrumarGalinheiro }, 'Arrumar');
  return moldura('Galinheiro velho', o, linha('galinha', 'Arrumar o galinheiro', 'De graça. Uma galinha vem morar nele', botao));
}

function painelDoQuarto(quarto: IdQuarto, o: OpcoesDoPainel): HTMLElement | null {
  const preco = o.regras.precoDoQuarto(o.estado, quarto);
  if (preco === null) return null;
  const canto = cantoDoQuarto(quarto);
  const { quadrados } = o.regras.lote(o.estado, { x: 0, y: 0 });
  const tralhas = quadrados.filter((q, i) => {
    const [x, y] = [i % 12, Math.floor(i / 12)];
    return q.tralha && x >= canto.x && x < canto.x + LADO_DO_QUARTO && y >= canto.y && y < canto.y + LADO_DO_QUARTO;
  }).length;
  const limpar = tralhas === 0 ? 'mato' : `mato e ${tralhas} ${tralhas === 1 ? 'tralha' : 'tralhas'}`;
  return moldura(
    'Mais um pedaço',
    o,
    linha('lote', `Mais ${LADO_DO_QUARTO ** 2} quadrados`, `Vem com ${limpar} para limpar`, botaoDePreco(preco, 'Comprar o pedaço', o, () => o.aoComprarQuarto(quarto))),
  );
}

/** O que o próximo nível da casa dá, em uma linha. */
function oQueACasaDa(o: OpcoesDoPainel, nivel: number): string {
  if (nivel < NIVEL_DO_SOBRADO) {
    const antes = o.regras.casaLibera(o.estado.casa);
    const depois = o.regras.casaLibera(nivel);
    const novas = depois.culturas.filter((c) => !antes.culturas.includes(c)).map((c) => NOME_DA_CULTURA[c].toLowerCase());
    return `Libera ${novas.join(' e ')} e até ${depois.galinhas} galinhas`;
  }
  if (nivel === NIVEL_DO_SOBRADO) {
    const vagas = vagasDaCasa(nivel) - vagasDaCasa(nivel - 1);
    return `Mais ${vagas} vagas de ajudante e um 4º pedido no quadro`;
  }
  if (nivel === NIVEL_DO_CAMINHAO) return `Vem o caminhão: o cesto leva mais ${CESTO_DO_CAMINHAO} e ele volta em ${SEGUNDOS_DO_CAMINHAO} s`;
  const n = nivel - NIVEL_DO_CAMINHAO - 1;
  const [artigo, nome] = DETALHES[n % DETALHES_DA_CASA]!;
  const detalhe = n < DETALHES_DA_CASA ? `${artigo} ${nome}` : `${artigo} ${nome} ganha cor nova`;
  const parte = (casa: number) => `${(100 * bonusDaCasa(casa)).toFixed(1).replace('.', ',').replace(',0', '')}%`;
  return `${detalhe[0]!.toUpperCase()}${detalhe.slice(1)} · a venda passa a valer +${parte(nivel)}`;
}

/** A casa e as galinhas, na frente das melhorias: são o que mais muda a fazenda. */
function linhasDaFazenda(o: OpcoesDoPainel): HTMLElement[] {
  const linhas: HTMLElement[] = [];
  const casa = o.regras.proximaCasa(o.estado);
  if (casa) {
    linhas.push(linha('casa', nomeDaCasa(casa.nivel), oQueACasaDa(o, casa.nivel), botaoDePreco(casa.preco, 'Aumentar a casa', o, o.aoMelhorarCasa)));
  }
  const galinha = o.regras.precoDaGalinha(o.estado);
  if (galinha !== null) {
    linhas.push(linha('galinha', 'Mais uma galinha', 'Come do cesto e bota ovo', botaoDePreco(galinha, 'Comprar galinha', o, o.aoComprarGalinha)));
  }
  return linhas;
}

function painelDoLote(lote: EnderecoLote, o: OpcoesDoPainel): HTMLElement | null {
  const preco = o.regras.precoDoLote(o.estado, lote);
  if (preco === null) return null;
  const { quadrados } = o.regras.lote(o.estado, lote);
  const tralhas = quadrados.filter((q) => q.tralha).length;
  const daEstrada = quadrados.filter((_, i) => eEstrada(quadradoDoIndice(lote, i))).length;
  const limpar = tralhas === 0 ? 'mato' : `mato e ${tralhas} ${tralhas === 1 ? 'tralha' : 'tralhas'}`;
  return moldura(
    'Lote vizinho',
    o,
    linha('lote', `Mais ${QUADRADOS_NO_LOTE - daEstrada} quadrados`, `Vem com ${limpar} para limpar${daEstrada ? '. A estrada passa por ele.' : ''}`, botaoDePreco(preco, 'Comprar o lote', o, () => o.aoComprarLote(lote))),
  );
}

/** O título (e as abas) ficam parados; só a lista rola. */
export function moldura(titulo: string, o: OpcoesDoPainel, ...linhas: HTMLElement[]): HTMLElement {
  return el(
    'section',
    { class: 'painel papel', id: 'painel', 'aria-label': titulo },
    el(
      'header',
      {},
      o.aoVoltar ? el('button', { type: 'button', class: 'voltar', id: 'voltar', 'aria-label': 'Voltar', 'data-foco': 'voltar', aoClicar: o.aoVoltar }, icone('voltar')) : null,
      el('h2', {}, titulo),
      el('button', { type: 'button', class: 'fechar', 'aria-label': 'Fechar', 'data-foco': 'fechar', aoClicar: o.aoFechar }, icone('fechar')),
    ),
    el('div', { class: 'rolagem', tabindex: '0' }, ...linhas),
  );
}

export interface Ficha {
  readonly chave: string;
  readonly desenho: NomeDoIcone;
  readonly nome: string;
  readonly marcada?: boolean;
  /** Precisa de atenção: sem serviço, sem moeda. */
  readonly alerta?: boolean;
  /** Cor na beira, em CSS. */
  readonly cor?: string;
  aoClicar(): void;
}

export const ficha = (f: Ficha): HTMLElement => {
  const b = el('button', { type: 'button', class: `ficha-de-troca${f.alerta ? ' alerta' : ''}`, 'data-ficha': f.chave, 'data-foco': `ficha ${f.chave}`, 'aria-pressed': f.marcada === undefined ? undefined : String(f.marcada), aoClicar: () => f.aoClicar() }, icone(f.desenho), el('span', {}, f.nome));
  if (f.cor) b.style.borderColor = f.cor;
  return b;
};

/** A fileira de cima do painel: passa de um para outro sem sair dele. Rola para o lado. */
export function comTira(painel: HTMLElement, qual: string, fichas: readonly Ficha[]): HTMLElement {
  if (fichas.length < 2) return painel;
  painel.querySelector('header')!.after(el('div', { class: 'tira', 'data-tira': qual, role: 'group', 'aria-label': 'Trocar' }, ...fichas.map(ficha)));
  return painel;
}

export function linha(desenho: NomeDoIcone, nome: string, ganho: string, acao: HTMLElement): HTMLElement {
  return el('div', { class: 'compra' }, icone(desenho), el('div', { class: 'ganho' }, el('strong', {}, nome), el('span', {}, ganho)), acao);
}

/** Sem moeda bastante o botão continua ali e responde: diz quanto falta, em vez de ficar mudo. */
export function botaoDePreco(preco: number, rotulo: string, o: OpcoesDoPainel, comprar: () => void): HTMLElement {
  const guardado = o.regras.reservado(o.estado);
  const falta = preco - (o.estado.moedas - guardado);
  return el(
    'button',
    {
      type: 'button',
      class: falta > 0 ? 'preco falta' : 'preco',
      'aria-disabled': falta > 0 ? 'true' : undefined,
      'aria-label': `${rotulo} por ${moedas(preco)}${falta > 0 ? `. ${faltaParaComprar(falta, guardado)}` : ''}`,
      'data-foco': rotulo,
      aoClicar: falta > 0 ? () => o.aoFaltar(falta) : comprar,
    },
    el('span', { class: 'valor' }, icone('moeda'), numero(preco)),
    el('small', {}, falta > 0 ? `${falta === 1 ? 'falta' : 'faltam'} ${numero(falta)}` : 'comprar'),
  );
}
