import { DA_EQUIPE, daEquipe, FUNCOES, MELHORIAS, type Estado, type IdFuncao, type IdMelhoria, type Setor } from '../contratos';
import { linhasDosBichos, type LinhasSeparadas } from './bichos';
import { corDoSetor, iconeDoSetor, linhasDasMaquinas, linhasDasPlantas, linhasDosLugares, linhasDosPredios, mandaNoCampo, nomeDoSetor } from './campo';
import { botaoDePreco, ficha, linha, moldura, type OpcoesDoPainel } from './compras';
import { ganhoDaMelhoria } from './contas';
import { el } from './elementos';
import { ICONE_DA_FUNCAO, NOME_DA_FUNCAO, linhasDaGente, motivoDeParado, nomeDoAjudante } from './gente';
import { icone, type NomeDoIcone } from './icones';
import { linhasDaIndustria } from './industria';
import { linhasDaNatureza } from './natureza';
import { linhasDoNivel } from './negocio';
import { NOME_DA_CULTURA, NOME_DA_MELHORIA, numero } from './textos';

/**
 * OS DOIS MENUS
 *
 * "Loja" só compra, separada por assunto. "Minha fazenda" só cuida do que já é seu: gente, áreas,
 * pedidos e produção. Só aparece o que a fazenda já abriu.
 */

/** Os assuntos da Loja, na ordem. */
const ASSUNTOS = [
  ['ferramentas', 'Ferramentas', 'foice'],
  ['casa', 'Casa e galinhas', 'casa'],
  ['gente', 'Ajudantes', 'livre'],
  ['maquinas', 'Máquinas', 'trator'],
  ['plantas', 'Árvores e estrada', 'laranja'],
  ['bichos', 'Bichos', 'leite'],
  ['fabricas', 'Fábricas e licenças', 'fabrica'],
  ['natureza', 'Água e energia', 'poco'],
] as const satisfies readonly (readonly [string, string, NomeDoIcone])[];
export type Aba = (typeof ASSUNTOS)[number][0];

/** Até este tanto de linhas, a Loja mostra tudo junto: quem está começando não precisa escolher assunto. */
const CABE_JUNTO = 6;

export type Parte = 'gente' | 'areas' | 'pedidos' | 'cuidar' | 'totais';
const PARTES: readonly (readonly [Parte, string])[] = [
  ['gente', 'Gente'],
  ['areas', 'Áreas'],
  ['pedidos', 'Pedidos'],
  ['cuidar', 'Produção'],
  ['totais', 'Metas'],
];

const ICONE_DA_MELHORIA: Record<IdMelhoria, NomeDoIcone> = { mao: 'livre', cesto: 'cesto', regador: 'regador' };

function linhasDasFerramentas(o: OpcoesDoPainel): HTMLElement[] {
  return MELHORIAS.map((id) => {
    const preco = o.regras.precoDaMelhoria(o.estado, id);
    const nivel = o.estado.melhorias[id];
    const nome = nivel === 0 ? NOME_DA_MELHORIA[id] : `${NOME_DA_MELHORIA[id]} · nível ${nivel}`;
    if (preco === null) return linha(ICONE_DA_MELHORIA[id], nome, 'Já está no máximo', el('span', { class: 'completo' }, 'Pronto'));
    return linha(ICONE_DA_MELHORIA[id], nome, ganhoDaMelhoria(o.regras, o.estado, id), botaoDePreco(preco, `Comprar ${NOME_DA_MELHORIA[id].toLowerCase()}`, o, () => o.aoComprarMelhoria(id)));
  });
}

/** A casa e as galinhas, e os prédios que mudam de lugar. */
function linhasDaCasa(o: OpcoesDoPainel, daFazenda: HTMLElement[]): HTMLElement[] {
  return [...daFazenda, ...linhasDosPredios(o)];
}

/** O que há para comprar em cada assunto. */
function aVenda(o: OpcoesDoPainel, daFazenda: HTMLElement[]): Record<Aba, HTMLElement[]> {
  return {
    ferramentas: linhasDasFerramentas(o),
    casa: linhasDaCasa(o, daFazenda),
    gente: linhasDaGente(o),
    maquinas: linhasDasMaquinas(o),
    plantas: linhasDasPlantas(o),
    bichos: [...linhasDosBichos(o).comprar, ...linhasDosLugares(o)],
    fabricas: [...linhasDaIndustria(o).comprar, ...linhasDoNivel(o)],
    natureza: linhasDaNatureza(o),
  };
}

/** O que já é seu e pede cuidado na aba "Produção". */
export function linhasDeCuidar(o: OpcoesDoPainel): HTMLElement[] {
  const bichos: LinhasSeparadas = linhasDosBichos(o);
  const industria = linhasDaIndustria(o);
  const paiol = o.estado.negocio
    ? [linha('paiol', 'Paiol', 'O que está guardado', el('button', { type: 'button', class: 'trocar', id: 'ver-paiol', 'data-foco': 'ver-paiol', aoClicar: o.aoVerPaiol }, 'Abrir'))]
    : [];
  const cuidar = [...bichos.cuidar, ...industria.cuidar];
  return cuidar.length ? [...cuidar, ...paiol] : [];
}

/** A aba já tem o que mostrar nesta fazenda? */
export function temParte(e: Estado, parte: Parte): boolean {
  if (parte === 'gente') return Boolean(e.gente?.ajudantes.length);
  if (parte === 'areas') return Boolean(e.campo) && mandaNoCampo(e);
  if (parte === 'pedidos') return Boolean(e.negocio);
  if (parte === 'totais') return Boolean(e.metas) || Object.keys(e.totais?.produzido ?? {}).length > 0;
  return Boolean(e.industria?.fabricas.length || e.bichos?.colmeias.length || Object.keys(e.bichos?.lugares ?? {}).length);
}

/** As abas de "Minha fazenda"; vazia enquanto não há menu. O quadro de pedidos sozinho não faz um: ele está no mapa. */
export function partesDaFazenda(e: Estado): Parte[] {
  // As metas também fazem menu: sem ele, não haveria como recebê-las.
  if (!temParte(e, 'gente') && !temParte(e, 'areas') && !temParte(e, 'cuidar') && !e.metas) return [];
  return PARTES.map(([p]) => p).filter((p) => temParte(e, p));
}

/** O título vira a troca entre os dois menus. O título continua lá para quem usa leitor de tela. */
function comTroca(painel: HTMLElement, qual: 'loja' | 'fazenda', o: OpcoesDoPainel): HTMLElement {
  if (!partesDaFazenda(o.estado).length) return painel;
  const lado = (id: 'loja' | 'fazenda', nome: string, desenho: NomeDoIcone) =>
    el('button', { type: 'button', class: 'lado', id: `lado-${id}`, 'data-foco': `lado ${id}`, 'aria-pressed': String(qual === id), aoClicar: () => o.aoTrocarMenu(id) }, icone(desenho), el('span', {}, nome));
  const titulo = painel.querySelector('h2')!;
  titulo.classList.add('so-leitor');
  titulo.after(el('div', { class: 'troca', role: 'group', 'aria-label': 'Menu' }, lado('loja', 'Loja', 'melhorar'), lado('fazenda', 'Minha fazenda', 'livre')));
  return painel;
}

export function comAbasDaFazenda(painel: HTMLElement, parte: Parte, o: OpcoesDoPainel): HTMLElement {
  comTroca(painel, 'fazenda', o);
  const partes = partesDaFazenda(o.estado);
  painel.dataset['aba'] = parte;
  painel.classList.add('folha');
  if (partes.length > 1) {
    const gente = o.estado.gente?.ajudantes.length ?? 0;
    const areas = o.estado.campo?.setores.length ?? 0;
    const conta: Partial<Record<Parte, number>> = { gente, areas };
    painel.querySelector('header')!.after(
      el(
        'div',
        { class: 'abas', role: 'tablist' },
        ...PARTES.filter(([p]) => partes.includes(p)).map(([p, nome]) =>
          el('button', { type: 'button', role: 'tab', class: 'aba', 'data-parte': p, 'data-foco': `parte ${p}`, 'aria-selected': String(p === parte), aoClicar: () => o.aoTrocarParte(p) }, conta[p] ? `${nome} ${conta[p]}` : nome),
        ),
      ),
    );
  }
  return painel;
}

/** A linha de um assunto: abre a lista dele e, havendo o que comprar já, o preço fica ali mesmo. */
function linhaDoAssunto(o: OpcoesDoPainel, id: Aba, nome: string, desenho: NomeDoIcone, linhas: HTMLElement[]): HTMLElement {
  const pronta = linhas.find((l) => l.querySelector('.preco:not(.falta)'));
  const preco = pronta?.querySelector<HTMLElement>('.preco');
  const detalhe = pronta ? pronta.querySelector('strong')!.textContent! : `${numero(linhas.length)} ${linhas.length === 1 ? 'coisa' : 'coisas'}`;
  if (preco) preco.dataset['foco'] = `direto ${id}`;
  return el(
    'div',
    { class: 'assunto' },
    el(
      'button',
      { type: 'button', class: 'abrir-assunto', 'data-aba': id, 'data-foco': `aba ${id}`, aoClicar: () => o.aoTrocarAba(id) },
      icone(desenho),
      el('span', { class: 'ganho' }, el('strong', {}, nome), el('span', {}, detalhe)),
      el('i', { class: 'seguir', 'aria-hidden': 'true' }, '›'),
    ),
    preco ?? null,
  );
}

export function painelDaLoja(o: OpcoesDoPainel, daFazenda: HTMLElement[]): HTMLElement {
  const venda = aVenda(o, daFazenda);
  const comAlgo = ASSUNTOS.filter(([id]) => venda[id].length > 0);
  const tudo = comAlgo.flatMap(([id]) => venda[id]);
  const junto = tudo.length <= CABE_JUNTO;
  const aberto = junto ? undefined : comAlgo.find(([id]) => id === o.aba);
  let painel: HTMLElement;
  if (aberto) {
    const [id, nome] = aberto;
    painel = moldura(nome, { ...o, aoVoltar: () => o.aoTrocarAba(null) }, ...venda[id]);
    painel.dataset['aba'] = id;
  } else {
    painel = moldura('Loja', o, ...(junto ? tudo : comAlgo.map(([id, nome, desenho]) => linhaDoAssunto(o, id, nome, desenho, venda[id]))));
    painel.dataset['aba'] = junto ? 'tudo' : 'assuntos';
    comTroca(painel, 'loja', o);
  }
  painel.classList.add('folha');
  return painel;
}

export function painelDaProducaoDaFazenda(o: OpcoesDoPainel): HTMLElement | null {
  const linhas = linhasDeCuidar(o);
  if (!linhas.length) return null;
  return comAbasDaFazenda(moldura('Produção', o, ...linhas), 'cuidar', o);
}

// ---------------------------------------------------------------- gente

/** `equipe`: quem é de uma área, faça o que fizer agora. */
export type Grupo = 'parados' | 'equipe' | IdFuncao;

export interface EscolhaDeGente {
  readonly grupo?: Grupo | undefined;
  readonly marcados?: readonly number[] | undefined;
  /** Escolhendo o que os marcados vão fazer, ou onde. */
  readonly modo?: 'funcao' | 'area' | undefined;
}

// Em função, e não em tabela: `gente.ts` e este arquivo se importam em roda.
export const nomeDoGrupo = (g: Grupo): string => (g === 'parados' ? 'Parados' : g === 'equipe' ? 'Áreas' : g === 'galinhas' ? 'Bichos' : NOME_DA_FUNCAO[g]);

/** A ordem dos grupos na lateral: quem está parado vem antes de todos. */
const GRUPOS: readonly Grupo[] = ['parados', 'equipe', 'colher', 'plantar', 'fabrica', 'trator', 'galinhas', 'vender', 'limpar'];

function quemEstaNoGrupo(o: OpcoesDoPainel, grupo: Grupo): number[] {
  const gente = o.estado.gente?.ajudantes ?? [];
  return gente.flatMap((a, i) => ((grupo === 'parados' ? motivoDeParado(a, o.estado, o.regras) !== null : grupo === 'equipe' ? daEquipe(a) : a.funcao === grupo && !daEquipe(a)) ? [i] : []));
}

const setoresDeGente = (estado: Estado): readonly Setor[] => (estado.campo?.setores ?? []).filter((s) => s.tipo !== 'pasto');

/** Onde a pessoa está, em poucas palavras. Não muda a cada tarefa, para a linha não se refazer debaixo do dedo. */
function ondeEsta(o: OpcoesDoPainel, i: number): string {
  const a = o.estado.gente!.ajudantes[i]!;
  const parado = motivoDeParado(a, o.estado, o.regras);
  if (parado) return parado;
  const setor = setoresDeGente(o.estado).find((s) => s.id === a.setor);
  if (setor) return setor.tipo === 'horta' ? `${nomeDoSetor(setor)} · ${NOME_DA_CULTURA[setor.cultura].toLowerCase()}` : nomeDoSetor(setor);
  if (a.funcao === 'plantar') return NOME_DA_CULTURA[a.cultura];
  if (a.funcao === 'colher' || a.funcao === 'limpar') return a.area.length ? 'Área pintada' : 'Perto da casa';
  return nomeDoGrupo(a.funcao!);
}

export function painelDaGente(escolha: EscolhaDeGente, o: OpcoesDoPainel): HTMLElement | null {
  const gente = o.estado.gente?.ajudantes ?? [];
  if (!gente.length) return null;
  const grupos = GRUPOS.map((g) => [g, quemEstaNoGrupo(o, g)] as const).filter(([, quem]) => quem.length > 0);
  const [grupo, quem] = grupos.find(([g]) => g === escolha.grupo) ?? grupos[0]!;
  const marcados = (escolha.marcados ?? []).filter((i) => i < gente.length);
  const com = (mais: EscolhaDeGente) => () => o.aoEscolherGente({ grupo, marcados, ...mais });
  const pe = (...botoes: (HTMLElement | null)[]) => el('div', { class: 'pe' }, ...botoes);
  const botao = (texto: string, id: string, classe: string, aoClicar: () => void) => el('button', { type: 'button', class: classe, id, 'data-foco': id, aoClicar }, texto);
  const pessoas = marcados.length === 1 ? nomeDoAjudante(o.estado, marcados[0]!) : `${numero(marcados.length)} pessoas`;
  const verbo = marcados.length === 1 ? 'vai' : 'vão';
  let painel: HTMLElement;

  if (escolha.modo && marcados.length) {
    const cancelar = botao('Cancelar', 'cancelar-mudanca', 'trocar', com({}));
    if (escolha.modo === 'funcao') {
      // Com áreas, o serviço da terra é um só: a equipe. O trator se escolhe na área, que é onde ele anda.
      const temAreas = setoresDeGente(o.estado).length > 0;
      const funcoes = FUNCOES.filter((f) => f !== 'trator' && !(temAreas && DA_EQUIPE.includes(f)) && (f !== 'fabrica' || !!o.estado.industria?.fabricas.length));
      painel = moldura(
        'Gente',
        o,
        el('p', { class: 'pergunta' }, `O que ${pessoas} ${verbo} fazer?`),
        el(
          'div',
          { class: 'escolhas funcoes', role: 'group', 'aria-label': 'Serviço' },
          temAreas ? el('button', { type: 'button', class: 'escolha', 'data-escolha': 'equipe', 'data-foco': 'equipe', aoClicar: com({ modo: 'area' }) }, icone('setor'), el('span', {}, 'Uma área')) : null,
          ...funcoes.map((f) => el('button', { type: 'button', class: 'escolha', 'data-escolha': f, 'data-foco': f, aoClicar: () => o.aoMudarVarios(marcados, { funcao: f }) }, icone(ICONE_DA_FUNCAO[f]), el('span', {}, nomeDoGrupo(f)))),
        ),
      );
    } else {
      painel = moldura(
        'Gente',
        o,
        el('p', { class: 'pergunta' }, `Para qual área ${verbo} ${pessoas}?`),
        el('div', { class: 'fichas', role: 'group', 'aria-label': 'Área' }, ...setoresDeGente(o.estado).map((s) => ficha({ chave: `area-${s.id}`, desenho: iconeDoSetor(s), nome: nomeDoSetor(s), cor: corDoSetor(s), aoClicar: () => o.aoMudarVarios(marcados, { setor: s.id }) }))),
      );
    }
    painel.append(pe(cancelar));
  } else {
    const lado = el(
      'div',
      { class: 'grupos', role: 'group', 'aria-label': 'Serviços' },
      ...grupos.map(([g, deles]) =>
        el(
          'button',
          { type: 'button', class: g === 'parados' ? 'grupo alerta' : 'grupo', 'data-grupo': g, 'data-foco': `grupo ${g}`, 'aria-pressed': String(g === grupo), aoClicar: () => o.aoEscolherGente({ grupo: g }) },
          icone(g === 'parados' ? 'livre' : g === 'equipe' ? 'setor' : ICONE_DA_FUNCAO[g]),
          el('span', {}, `${nomeDoGrupo(g)} ${numero(deles.length)}`),
        ),
      ),
    );
    const linhas = quem.map((i) => {
      const marcado = marcados.includes(i);
      const parado = motivoDeParado(gente[i]!, o.estado, o.regras) !== null;
      return el(
        'div',
        { class: `pessoa${marcado ? ' marcada' : ''}${parado ? ' parada' : ''}` },
        el(
          'button',
          { type: 'button', class: 'marcar', role: 'checkbox', 'aria-checked': String(marcado), 'data-marcar': String(i), 'data-foco': `marcar ${i}`, aoClicar: com({ marcados: marcado ? marcados.filter((m) => m !== i) : [...marcados, i] }) },
          el('i', { class: 'caixa', 'aria-hidden': 'true' }, marcado ? '✓' : ''),
          el('span', { class: 'ganho' }, el('strong', {}, nomeDoAjudante(o.estado, i)), el('span', {}, ondeEsta(o, i))),
        ),
        el('button', { type: 'button', class: 'ver', 'data-ajudante': String(i), 'data-foco': `ajudante ${i}`, 'aria-label': `Ver ${nomeDoAjudante(o.estado, i)}`, aoClicar: () => o.aoVerAjudante(i) }, '›'),
      );
    });
    painel = moldura('Gente', o, el('div', { class: 'gente' }, lado, el('div', { class: 'lista-de-gente' }, ...linhas)));
    const todos = quem.every((i) => marcados.includes(i));
    painel.append(
      marcados.length
        ? pe(
            botao(`${numero(marcados.length)}: mudar serviço`, 'mudar-servico', 'forte', com({ modo: 'funcao' })),
            setoresDeGente(o.estado).length ? botao(`${numero(marcados.length)}: mudar área`, 'mudar-area', 'trocar', com({ modo: 'area' })) : null,
          )
        : pe(botao('Marcar todos', 'marcar-todos', 'trocar', com({ marcados: quem })), botao('Contratar', 'ir-contratar', 'forte', o.aoVerGente)),
    );
    if (marcados.length && !todos) painel.querySelector<HTMLElement>('.lista-de-gente')!.prepend(botao('Marcar todos deste grupo', 'marcar-todos', 'trocar', com({ marcados: quem })));
  }
  comAbasDaFazenda(painel, 'gente', o);
  painel.dataset['aba'] = `gente ${escolha.modo ?? grupo}`;
  return painel;
}
