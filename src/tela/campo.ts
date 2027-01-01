import {
  CORES_DE_SETOR,
  LADO_DO_QUARTO,
  daEquipe,
  nomeDoAjudante,
  quadradoDoQuarto,
  tempoDeJogo,
  type Acao,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type EquipeDaArea,
  type Estado,
  type GargaloDoSetor,
  type IdCultura,
  type IdPredio,
  type Jogo,
  type Mundo,
  type PainelDoSetor,
  type Regras,
  type Setor,
  type TipoDeSetor,
} from '../contratos';
import { DADOS_DAS_ARVORES, PRECO_DA_ESTRADA } from '../dados';
import { COR_DO_SETOR } from '../mundo/campo';
import { NOME_DO_PREDIO, quartoDe } from './bichos';
import { botaoDePreco, comTira, ficha, linha, moldura, type OpcoesDoPainel } from './compras';
import { blocoDaRotacao, escolhaDaRotacao } from './natureza';
import { fichaDaPessoa } from './gente';
import { el, escrever } from './elementos';
import { icone, type NomeDoIcone } from './icones';
import { numero } from './textos';

/**
 * O CAMPO NA TELA (Etapa 5): a aba "Campo", o painel do setor, o do pomar e o jeito de desenhar no mapa
 * (setor, estrada e árvore).
 */
export type PedidoDeDesenho =
  | { readonly o: 'setor'; readonly tipo: TipoDeSetor; readonly id?: number }
  | { readonly o: 'estrada' }
  | { readonly o: 'limpar' }
  | { readonly o: 'arvore'; readonly arvore: 'laranja' | 'banana' };

export interface AcoesDoCampo {
  fazer(acao: Acao): boolean;
  comprar(acao: Acao, recado: string): void;
  desenhar(pedido: PedidoDeDesenho): void;
  abrirSetor(id: number): void;
  renomear(inicial: string, salvar: (texto: string) => void): void;
  verDeLonge(): void;
  mudarPredio(predio: IdPredio): void;
  /** Faz e conta o que aconteceu, com o Desfazer à mão. */
  reorganizar(acao: Acao): void;
  modoDoSetor(id: number, modo?: 'juntar' | 'trazer' | 'rotacao', escolha?: readonly IdCultura[]): void;
  /** Na Loja, as máquinas. */
  verMaquinas(): void;
}

const NOME_DO_TIPO: Record<TipoDeSetor, string> = { horta: 'Horta', pomar: 'Pomar', pasto: 'Pasto' };
const ICONE_DO_TIPO: Record<TipoDeSetor, NomeDoIcone> = { horta: 'alface', pomar: 'laranja', pasto: 'leite' };
const ICONE_DO_PREDIO: Record<IdPredio, NomeDoIcone> = { paiol: 'paiol', alojamento: 'casa', esterqueira: 'adubo' };
const NOME_DA_ARVORE = { laranja: 'laranjeira', banana: 'bananeira' } as const;
const GARGALO: Record<GargaloDoSetor, string> = {
  andando: 'Tudo andando',
  semAjudantes: 'Ninguém trabalha aqui',
  faltaGente: 'Falta gente para dar conta',
  semDinheiro: 'Faltam moedas para o salário ou a semente',
  paiolCheio: 'Sem lugar no paiol',
  faltaAdubo: 'Falta adubo',
  semEstrada: 'Sem estrada',
  semArvores: 'Sem árvores: plante no pomar',
};
/** Os prédios que mudam de lugar, de graça. */
export function linhasDosPredios(o: OpcoesDoPainel): HTMLElement[] {
  const s = o.regras.situacaoDaSede(o.estado);
  if (!s) return [];
  return s.predios.map(({ id, fora }) =>
    linha(
      ICONE_DO_PREDIO[id],
      NOME_DO_PREDIO[id],
      fora ? 'Fora do lugar de sempre' : 'Levar para outro lugar é de graça',
      el('div', { class: 'mais-menos' }, fora ? botao('Voltar', `voltar-${id}`, () => void o.campo.fazer({ tipo: 'mudarPredio', em: o.hora(), predio: id, canto: null })) : null, botao('Mudar', `mudar-${id}`, () => o.campo.mudarPredio(id))),
    ),
  );
}

export function painelDosPredios(o: OpcoesDoPainel): HTMLElement | null {
  const linhas = linhasDosPredios(o);
  return linhas.length ? moldura('Mudar de lugar', o, ...linhas) : null;
}

export const nomeDoSetor = (s: Setor): string => s.nome || `${NOME_DO_TIPO[s.tipo]} ${s.id}`;
export const iconeDoSetor = (s: Setor): NomeDoIcone => (s.tipo === 'horta' ? s.cultura : ICONE_DO_TIPO[s.tipo]);
export const corDoSetor = (s: Setor): string => css(COR_DO_SETOR[s.cor % COR_DO_SETOR.length]!);
const css = (cor: number): string => `#${cor.toString(16).padStart(6, '0')}`;

const botao = (texto: string, chave: string, aoClicar: () => void, forte = false): HTMLButtonElement =>
  el('button', { type: 'button', class: forte ? 'forte' : 'trocar', 'data-foco': chave, 'data-campo': chave, aoClicar }, texto);

const agora = (o: OpcoesDoPainel) => tempoDeJogo(o.estado.relogio, o.hora());

// ---------------------------------------------------------------- aba "Áreas"
const pessoas = (n: number): string => `${numero(n)} ${n === 1 ? 'pessoa' : 'pessoas'}`;

/** Quem está na área e quantos ela pede: "Trator e 2 pessoas · o trator dá conta". */
function quemEQuantos({ precisa, tem, tratores }: EquipeDaArea): string {
  const quem = [tratores.length ? (tratores.length === 1 ? 'Trator' : `${tratores.length} tratores`) : '', tem ? pessoas(tem) : ''].filter(Boolean).join(' e ') || 'Ninguém';
  if (!tratores.length) return `${quem} · precisa de ${precisa}`;
  if (!tem && !precisa) return tratores.length === 1 ? 'O trator dá conta sozinho' : `${tratores.length} tratores dão conta sozinhos`;
  return `${quem} · ${precisa ? `precisa de ${precisa} além dele` : tratores.length === 1 ? 'o trator dá conta' : 'eles dão conta'}`;
}

/** Sobra, falta ou está completa. */
function etiqueta({ precisa, tem }: EquipeDaArea): HTMLElement {
  const n = Math.abs(tem - precisa);
  const [classe, texto] = tem > precisa ? ['sobra', `${n === 1 ? 'Sobra' : 'Sobram'} ${n}`] : tem < precisa ? ['falta', `${n === 1 ? 'Falta' : 'Faltam'} ${n}`] : ['completa', 'Completa'];
  return el('span', { class: `etiqueta ${classe}` }, texto);
}

/** As áreas que já existem, com quem trabalha e quantos ela pede, e as que dá para criar. */
function linhasDasAreas(o: OpcoesDoPainel): HTMLElement[] {
  const linhas: HTMLElement[] = [];
  let [precisam, tem] = [0, 0];
  for (const setor of o.estado.campo!.setores) {
    const p = o.regras.painelDoSetor(o.estado, setor.id, agora(o));
    if (!p) continue;
    precisam += p.equipe.precisa;
    tem += p.equipe.tem;
    // Falta de gente já está na etiqueta; o resto se diz com palavras.
    const outro = p.gargalo !== 'andando' && p.gargalo !== 'faltaGente' && p.gargalo !== 'semAjudantes';
    const abrir = el(
      'button',
      { type: 'button', class: 'abrir-area', 'data-foco': `setor-${setor.id}`, 'data-campo': `setor-${setor.id}`, aoClicar: () => o.campo.abrirSetor(setor.id) },
      icone(iconeDoSetor(setor)),
      el('span', { class: 'ganho' }, el('strong', {}, nomeDoSetor(setor)), el('span', {}, quemEQuantos(p.equipe)), outro ? el('span', { class: 'parado' }, GARGALO[p.gargalo]) : null),
      setor.tipo === 'pasto' ? null : etiqueta(p.equipe),
      el('i', { class: 'seguir', 'aria-hidden': 'true' }, '›'),
    );
    const uma = el('div', { class: 'area' }, abrir);
    uma.style.boxShadow = `inset 4px 0 0 ${css(COR_DO_SETOR[setor.cor % COR_DO_SETOR.length]!)}`;
    linhas.push(uma);
  }
  const parados = semServico(o.estado).length;
  const livres = o.regras.situacaoDoCampo(o.estado)?.tratoresLivres ?? 0;
  if (linhas.length && o.estado.gente?.ajudantes.length) {
    const falta = precisam - tem - parados;
    linhas.unshift(
      el(
        'div',
        { class: 'resumo-das-areas' },
        el(
          'span',
          { class: 'ganho', id: 'quantas-pessoas' },
          el('strong', { class: falta > 0 ? 'parado' : '' }, `As áreas pedem ${pessoas(precisam)}`),
          el('span', {}, `Trabalham ${numero(tem)}${parados ? `, e ${numero(parados)} sem serviço` : ''}${livres ? `. ${numero(livres)} ${livres === 1 ? 'trator parado' : 'tratores parados'}` : ''}`),
        ),
        botao('Repartir', 'repartir', () => o.campo.reorganizar({ tipo: 'repartirPessoas', em: o.hora() }), true),
      ),
    );
  }
  const novos = el('div', { class: 'dupla' }, botao('Horta', 'novo-horta', () => o.campo.desenhar({ o: 'setor', tipo: 'horta' })), botao('Pomar', 'novo-pomar', () => o.campo.desenhar({ o: 'setor', tipo: 'pomar' })));
  linhas.push(linha('setor', 'Nova área', 'Horta: a equipe planta e colhe. Pomar: só colhe as árvores que você plantou', novos));
  return linhas;
}

/** Para redesenhar a fazenda: arrumar, parar, limpar e começar de novo. Tudo volta com Desfazer. */
function linhasDeReorganizar(o: OpcoesDoPainel): HTMLElement[] {
  const { setores } = o.estado.campo!;
  const gente = o.estado.gente?.ajudantes ?? [];
  const daTerra = gente.filter((a) => a.funcao === 'plantar' || a.funcao === 'colher' || a.funcao === 'limpar' || a.funcao === 'trator').length;
  const quartos = setores.flatMap((s) => s.quartos);
  const repetidos = quartos.length - new Set(quartos).size;
  const linhas: HTMLElement[] = [];
  if (repetidos) linhas.push(el('p', { class: 'gargalo parado', id: 'repetidas' }, `${setores.length} áreas, e ${numero(repetidos)} pedaços estão em mais de uma.`));
  if (daTerra) linhas.push(linha('setor', setores.length ? 'Arrumar para mim' : 'Criar áreas para mim', 'Junta o que é vizinho e igual, sem uma por cima da outra, e reparte as pessoas', botao('Arrumar', 'arrumar', () => o.campo.reorganizar({ tipo: 'arrumarSetores', em: o.hora() }))));
  linhas.push(
    el(
      'div',
      { class: 'tres reorganizar' },
      daTerra ? botao('Parar todos', 'parar-todos', () => o.campo.reorganizar({ tipo: 'pararTodos', em: o.hora() })) : null,
      botao('Limpar a terra', 'limpar-terra', () => o.campo.desenhar({ o: 'limpar' })),
      setores.length ? botao('Ver de longe', 'longe', o.campo.verDeLonge) : null,
      setores.length ? botao('Apagar áreas', 'apagar-todas', () => o.campo.reorganizar({ tipo: 'apagarSetores', em: o.hora() })) : null,
    ),
  );
  return linhas;
}

/** Com esta lista aberta, a terra ganha a cor de cada área. */
export function painelDasAreas(o: OpcoesDoPainel): HTMLElement | null {
  return o.estado.campo ? moldura('Áreas', o, ...linhasDasAreas(o), ...linhasDeReorganizar(o)) : null;
}

/** Fazenda de um lote e sem ajudante ainda não precisa mandar em áreas. */
export const mandaNoCampo = (estado: Estado): boolean => Boolean(estado.campo && (estado.gente || estado.campo.setores.length || Object.keys(estado.lotes).length > 1));

/** Na Loja: trator, carreta e os níveis deles. */
export function linhasDasMaquinas(o: OpcoesDoPainel): HTMLElement[] {
  const campo = o.estado.campo;
  const s = o.regras.situacaoDoCampo(o.estado);
  if (!campo || !s || !mandaNoCampo(o.estado)) return [];
  const linhas: HTMLElement[] = [];
  linhas.push(linha('trator', `Trator${campo.tratores.length ? ` · ${campo.tratores.length}` : ''}`, s.temEstrada ? 'Colhe, prepara e planta sozinho, pelo serviço de 4' : 'Precisa de estrada ligada à casa', botaoDePreco(s.precoDoTrator, 'Comprar trator', o, () => o.campo.comprar({ tipo: 'comprarTrator', em: o.hora() }, 'O trator chegou! Abra uma área na estrada e ponha um motorista.'))));
  campo.tratores.forEach((nivel, trator) => {
    linhas.push(linha('trator', `Trator ${trator + 1} · nível ${nivel + 1}`, 'Melhorar: anda mais rápido', botaoDePreco(s.precoDoNivelDoTrator[trator]!, `Melhorar trator ${trator + 1}`, o, () => o.campo.comprar({ tipo: 'melhorarTrator', em: o.hora(), trator }, 'O trator ficou melhor.'))));
  });
  if (s.precoDaCarreta !== null) {
    linhas.push(linha('caminhonete', 'Carreta', 'Vem pela estrada e divide as vendas com a caminhonete', botaoDePreco(s.precoDaCarreta, 'Comprar carreta', o, () => o.campo.comprar({ tipo: 'comprarCarreta', em: o.hora() }, 'A carreta chegou! Ela espera na estrada.'))));
  } else if (s.precoDoNivelDaCarreta !== null) {
    linhas.push(linha('caminhonete', `Carreta · nível ${campo.carreta! + 1}`, 'Melhorar: volta mais cedo', botaoDePreco(s.precoDoNivelDaCarreta, 'Melhorar carreta', o, () => o.campo.comprar({ tipo: 'melhorarCarreta', em: o.hora() }, 'A carreta ficou melhor.'))));
  }
  return linhas;
}

/** Na Loja: a estrada e as mudas. */
export function linhasDasPlantas(o: OpcoesDoPainel): HTMLElement[] {
  const campo = o.estado.campo;
  if (!campo || !o.regras.situacaoDoCampo(o.estado) || !mandaNoCampo(o.estado)) return [];
  const temEstrada = campo.estradas.length > 0;
  const linhas = [
    linha('estrada', 'Estrada', temEstrada ? 'Área na estrada rende mais' : `Liga a casa às áreas: elas rendem até 40% mais. ${numero(PRECO_DA_ESTRADA)} por quadrado`, botao('Desenhar', 'estrada', () => o.campo.desenhar({ o: 'estrada' }), true)),
  ];
  for (const arvore of ['laranja', 'banana'] as const) {
    const { muda, venda, frutas } = DADOS_DAS_ARVORES[arvore];
    const quantas = campo.arvores.filter((a) => a.tipo === arvore).length;
    const nome = `${arvore === 'laranja' ? 'Laranjeira' : 'Bananeira'}${quantas ? ` · ${quantas}` : ''}`;
    linhas.push(linha(arvore, nome, `${numero(muda)} a muda. Planta uma vez e dá ${frutas} frutas de ${numero(venda)} para sempre`, botao('Plantar', `plantar-${arvore}`, () => o.campo.desenhar({ o: 'arvore', arvore }))));
  }
  return linhas;
}

/** Na aba "Bichos": currais maiores, mais de um e a esterqueira. */
export function linhasDosLugares(o: OpcoesDoPainel): HTMLElement[] {
  const b = o.estado.bichos;
  const s = o.regras.situacaoDoCampo(o.estado);
  if (!b || !s) return [];
  const linhas: HTMLElement[] = [];
  for (const lugar of ['curral', 'chiqueiro'] as const) {
    if (!b.lugares[lugar]) continue;
    const nome = lugar === 'curral' ? 'Curral' : 'Chiqueiro';
    const nivel = b.niveis?.[lugar] ?? 0;
    linhas.push(linha(lugar === 'curral' ? 'leite' : 'trufa', `${nome} maior · nível ${nivel + 1}`, '+4 vagas', botaoDePreco(s.precoDoNivelDoLugar[lugar]!, `Aumentar ${nome.toLowerCase()}`, o, () => o.campo.comprar({ tipo: 'melhorarLugar', em: o.hora(), lugar }, `${nome} maior: cabem mais 4.`))));
    const extras = (b.mais ?? []).map((m, outro) => ({ ...m, outro })).filter((m) => m.lugar === lugar);
    extras.forEach((m, n) => {
      const custo = s.precoDoNivelDosOutros[m.outro]!;
      linhas.push(linha(lugar === 'curral' ? 'leite' : 'trufa', `${nome} ${n + 2} · nível ${m.nivel + 1}`, '+4 vagas', botaoDePreco(custo, `Aumentar ${nome.toLowerCase()} ${n + 2}`, o, () => o.campo.comprar({ tipo: 'melhorarLugar', em: o.hora(), lugar, outro: m.outro }, `${nome} maior: cabem mais 4.`))));
    });
    const preco = s.precoDeOutroLugar[lugar]!;
    linhas.push(linha(lugar === 'curral' ? 'leite' : 'trufa', `Outro ${nome.toLowerCase()}`, 'Você escolhe onde. Cabem mais 6', botaoDePreco(preco, `Outro ${nome.toLowerCase()}`, o, () => o.aoPor(lugar, 'outro'))));
  }
  if (s.precoDaEsterqueira !== null) {
    linhas.push(linha('adubo', `Esterqueira · nível ${(b.esterqueira ?? 0) + 1}`, 'Faz o adubo mais depressa', botaoDePreco(s.precoDaEsterqueira, 'Aumentar a esterqueira', o, () => o.campo.comprar({ tipo: 'melhorarEsterqueira', em: o.hora() }, 'Esterqueira maior.'))));
  }
  return linhas;
}

// ---------------------------------------------------------------- equipe e trator
const maisOuMenos = (n: number, chave: string, de: string, muda: (quanto: 1 | -1) => void, podeMais = true): HTMLElement => {
  const menos = botao('−', `menos-${chave}`, () => muda(-1));
  menos.setAttribute('aria-label', `Tirar ${de}`);
  if (!n) menos.setAttribute('disabled', '');
  const mais = botao('+', `mais-${chave}`, () => muda(1));
  mais.setAttribute('aria-label', `Pôr mais ${de}`);
  if (!podeMais) mais.setAttribute('disabled', '');
  return el('div', { class: 'mais-menos' }, menos, el('strong', { class: 'quantos' }, numero(n)), mais);
};

function linhaDaEquipe({ setor, equipe }: PainelDoSetor, o: OpcoesDoPainel): HTMLElement {
  const { precisa, tratores } = equipe;
  const faz = setor.tipo === 'pomar' ? 'Colhe as frutas' : 'Planta, colhe e limpa';
  const quantos = precisa ? `Precisa de ${pessoas(precisa)}${tratores.length ? ' além do trator' : ''}` : tratores.length ? 'O trator dá conta' : 'Não precisa de ninguém';
  return linha('livre', 'Equipe', `${faz}. ${quantos}`, maisOuMenos(equipe.tem, 'equipe', 'uma pessoa', (muda) => o.campo.reorganizar({ tipo: 'ajudanteNoSetor', em: o.hora(), setor: setor.id, quem: 'equipe', muda })));
}

const FAZ_SOZINHO = 'Colhe, prepara e planta sozinho';
/** Um toque põe o trator: o jogo acha quem dirige. */
function linhaDoTrator({ setor, equipe, bonus }: PainelDoSetor, o: OpcoesDoPainel): HTMLElement[] {
  const quantos = o.estado.campo!.tratores.length;
  if (setor.tipo !== 'horta' || !quantos) return [];
  const { tratores, tratorVale } = equipe;
  const muda = (quanto: 1 | -1) => o.campo.reorganizar({ tipo: 'ajudanteNoSetor', em: o.hora(), setor: setor.id, quem: 'trator', muda: quanto });
  if (tratores.length) {
    const vale = tratores.reduce((n, t) => n + t.vale, 0);
    const quem = tratores.map((t) => nomeDoAjudante(o.estado, t.ajudante));
    return [linha('trator', 'Trator', `${quem.length > 2 ? `${quem.length} pessoas dirigem` : `${quem.join(' e ')} ${quem.length === 1 ? 'dirige' : 'dirigem'}`}. Faz o serviço de ${numero(vale)}`, maisOuMenos(tratores.length, 'trator', 'um trator', muda, tratorVale !== null))];
  }
  if (!bonus) return [linha('trator', 'Trator', 'Só chega onde há rua até a casa', botao('Abrir rua', 'rua-do-trator', () => o.campo.desenhar({ o: 'estrada' })))];
  if (tratorVale === null) return [linha('trator', 'Trator', `${quantos === 1 ? 'O seu está' : `Os ${numero(quantos)} estão`} em outras áreas`, botao('Comprar', 'comprar-trator', () => o.campo.verMaquinas()))];
  return [linha('trator', 'Trator', `${FAZ_SOZINHO}, por ${pessoas(tratorVale)}`, botao('Pôr trator', 'mais-trator', () => muda(1), true))];
}

/** As áreas aonde o trator chega, a que mais precisa primeiro. */
export function areasDoTrator(regras: Regras, estado: Estado, quando: ReturnType<typeof tempoDeJogo>): PainelDoSetor[] {
  return (estado.campo?.setores ?? [])
    .flatMap((s) => (s.tipo === 'horta' ? (regras.painelDoSetor(estado, s.id, quando) ?? []) : []))
    .filter((p) => p.bonus > 0)
    .sort((a, b) => Number(b.equipe.pedeTrator) - Number(a.equipe.pedeTrator) || b.equipe.precisa - a.equipe.precisa);
}

/** Tocou num trator parado: aonde ele vai? */
export function painelDoTrator(trator: number, o: OpcoesDoPainel): HTMLElement | null {
  const nivel = o.estado.campo?.tratores[trator];
  if (nivel === undefined || o.estado.gente?.ajudantes.some((a) => a.trator === trator)) return null;
  const titulo = `Trator ${trator + 1} · nível ${nivel + 1}`;
  if (!o.estado.gente?.ajudantes.length) return moldura(titulo, o, el('p', { class: 'pergunta' }, 'Ele precisa de alguém para dirigir.'), botao('Contratar', 'contratar-motorista', o.aoVerGente, true));
  const areas = areasDoTrator(o.regras, o.estado, agora(o));
  if (!areas.length) return moldura(titulo, o, el('p', { class: 'pergunta' }, 'Ele só chega onde há rua: ligue uma horta à casa.'), botao('Abrir rua', 'rua-do-trator', () => o.campo.desenhar({ o: 'estrada' }), true));
  return moldura(
    titulo,
    o,
    el('p', { class: 'pergunta' }, `Para qual área? ${FAZ_SOZINHO}, e o jogo acha quem dirige.`),
    ...areas.map((p) => linha(iconeDoSetor(p.setor), nomeDoSetor(p.setor), quemEQuantos(p.equipe), botao('Pôr aqui', `trator-em-${p.setor.id}`, () => o.campo.reorganizar({ tipo: 'ajudanteNoSetor', em: o.hora(), setor: p.setor.id, quem: 'trator', muda: 1, trator }), p.equipe.pedeTrator))),
  );
}

// ---------------------------------------------------------------- painel do setor
export function painelDoSetorNaTela(id: number, o: OpcoesDoPainel, modo?: 'juntar' | 'trazer' | 'rotacao', escolha?: readonly IdCultura[]): HTMLElement | null {
  const p = o.regras.painelDoSetor(o.estado, id, agora(o));
  if (!p || !o.estado.campo) return null;
  const { setor } = p;
  const { setores } = o.estado.campo;
  const tira = (painel: HTMLElement) => comTira(painel, 'areas', setores.map((s) => ({ chave: `ir-${s.id}`, desenho: iconeDoSetor(s), nome: nomeDoSetor(s), cor: corDoSetor(s), marcada: s.id === id, aoClicar: () => o.campo.abrirSetor(s.id) })));
  const gente = o.estado.gente?.ajudantes ?? [];
  if (modo === 'rotacao' && setor.tipo === 'horta') {
    const atual = escolha ?? setor.rotacao ?? [];
    return escolhaDaRotacao(setor, nomeDoSetor(setor), o, atual, (nova) => o.campo.modoDoSetor(id, 'rotacao', nova), () => o.campo.modoDoSetor(id));
  }
  if (modo) {
    const pronto = botao('Pronto', 'fim-do-modo', () => o.campo.modoDoSetor(id), true);
    if (modo === 'juntar') {
      const outras = setores.filter((s) => s !== setor && s.tipo === setor.tipo);
      return moldura(nomeDoSetor(setor), o, el('p', { class: 'pergunta' }, 'Juntar com qual? A terra e as pessoas dela vêm para cá.'), el('div', { class: 'fichas' }, ...outras.map((s) => ficha({ chave: `juntar-${s.id}`, desenho: iconeDoSetor(s), nome: nomeDoSetor(s), cor: corDoSetor(s), aoClicar: () => void o.campo.fazer({ tipo: 'juntarSetores', em: o.hora(), setor: id, com: s.id }) }))), pronto);
    }
    // Quem está sem serviço vem primeiro.
    const fora = gente.flatMap((a, i) => (a.setor === id || a.funcao === 'galinhas' || a.funcao === 'vender' || a.funcao === 'fabrica' ? [] : [i])).sort((a, b) => Number(gente[a]!.funcao !== null) - Number(gente[b]!.funcao !== null));
    return moldura(nomeDoSetor(setor), o, el('p', { class: 'pergunta' }, 'Quem vem para cá?'), el('div', { class: 'fichas' }, ...fora.map((i) => ficha(fichaDaPessoa(o, i, () => void o.campo.fazer({ tipo: 'mandarParaSetor', em: o.hora(), ajudante: i, setor: id }))))), pronto);
  }
  const resumo = el('p', { class: 'gargalo' + (p.gargalo === 'andando' ? '' : ' parado'), id: 'gargalo' }, GARGALO[p.gargalo]);
  const conta = el('p', { class: 'conta-do-setor' }, `Uns ${numero(Math.round(p.porMinuto))} por minuto · ${p.bonus ? `estrada +${p.bonus}%` : 'sem estrada'} · ${setor.tipo === 'pomar' ? `${numero(p.arvores)} árvores` : `${numero(p.plantadas)} de ${numero(p.casas)} plantados`}`);
  const linhas: HTMLElement[] = [resumo, conta];

  if (setor.tipo !== 'pasto') linhas.push(linhaDaEquipe(p, o), ...linhaDoTrator(p, o));
  if (setor.tipo !== 'pasto' && gente.length) {
    const daqui = gente.flatMap((a, i) => (a.setor === id && (daEquipe(a) || a.funcao === 'trator') ? [i] : []));
    linhas.push(el('div', { class: 'fichas', role: 'group', 'aria-label': 'Quem trabalha aqui' }, ...daqui.map((i) => ficha(fichaDaPessoa(o, i, () => o.aoVerAjudante(i)))), ficha({ chave: 'trazer', desenho: 'melhorar', nome: 'Trazer', aoClicar: () => o.campo.modoDoSetor(id, 'trazer') })));
  }
  if (setor.tipo === 'horta') {
    const culturas = [...o.regras.casaLibera(o.estado.casa).culturas, ...(o.estado.negocio?.licencas ?? [])];
    linhas.push(...blocoDaRotacao(setor, o, () => o.campo.modoDoSetor(id, 'rotacao')));
    linhas.push(
      el(
        'div',
        { class: 'culturas-do-setor', role: 'group', 'aria-label': 'O que plantar aqui' },
        ...[...new Set<IdCultura>(culturas)].map((c) =>
          el('button', { type: 'button', class: 'trocar', 'data-foco': `cultura-${c}`, 'data-campo': `cultura-${c}`, 'aria-label': `Plantar ${c}`, 'aria-pressed': String(c === setor.cultura && !setor.rotacao), aoClicar: () => void o.campo.fazer({ tipo: 'mudarSetor', em: o.hora(), setor: id, cultura: c }) }, icone(c)),
        ),
      ),
    );
  }
  const cor = botao('Cor', 'cor', () => void o.campo.fazer({ tipo: 'mudarSetor', em: o.hora(), setor: id, cor: (setor.cor + 1) % CORES_DE_SETOR }));
  cor.style.borderColor = css(COR_DO_SETOR[setor.cor % COR_DO_SETOR.length]!);
  cor.style.borderWidth = '4px';
  linhas.push(
    el(
      'div',
      { class: 'tres' },
      botao('Nome', 'nome', () => o.campo.renomear(nomeDoSetor(setor), (nome) => void o.campo.fazer({ tipo: 'mudarSetor', em: o.hora(), setor: id, nome }))),
      cor,
      botao('Tamanho', 'area', () => o.campo.desenhar({ o: 'setor', tipo: setor.tipo, id })),
    ),
    el(
      'div',
      { class: 'tres' },
      setores.some((s) => s !== setor && s.tipo === setor.tipo) ? botao('Juntar', 'juntar', () => o.campo.modoDoSetor(id, 'juntar')) : null,
      setor.tipo === 'horta' ? botao('Tirar plantas', 'limpar-area', () => o.campo.reorganizar({ tipo: 'arrancarPlantas', em: o.hora(), quartos: setor.quartos })) : null,
      botao('Apagar', 'apagar-area', () => o.campo.reorganizar({ tipo: 'apagarSetores', em: o.hora(), setores: [id] })),
    ),
  );
  return tira(moldura(nomeDoSetor(setor), o, ...linhas));
}

export function painelDaArvore(quadrado: EnderecoQuadrado, o: OpcoesDoPainel): HTMLElement | null {
  const a = o.estado.campo?.arvores.find((v) => quadrado.x >= v.x && quadrado.x < v.x + 2 && quadrado.y >= v.y && quadrado.y < v.y + 2);
  if (!a) return null;
  const falta = a.prontaEm - agora(o);
  const quando = falta <= 0 ? 'Tem fruta: pegue o cesto e colha' : `Fruta em ${Math.ceil(falta / 60_000)} min`;
  const nome = a.tipo === 'laranja' ? 'Laranjeira' : 'Bananeira';
  return moldura(nome, o, linha(a.tipo, nome, quando, botao('Arrancar', 'arrancar', () => void o.campo.fazer({ tipo: 'arrancarArvore', em: o.hora(), quadrado: { x: a.x, y: a.y } }))));
}

// ---------------------------------------------------------------- desenhar no mapa
export interface OpcoesDoDesenho {
  readonly jogo: Jogo;
  readonly regras: Regras;
  readonly mundo: Mundo;
  readonly lugar: HTMLElement;
  hora(): number;
  fazer(acao: Acao): boolean;
  aoMudar(): void;
  aoCriarSetor(id: number): void;
  reorganizar(acao: Acao): void;
}

export function criarDesenho(o: OpcoesDoDesenho) {
  let pedido: PedidoDeDesenho | null = null;
  const quartos = new Set<ChaveQuarto>();
  const quadrados = new Map<string, EnderecoQuadrado>();
  let tirando = false;
  let marcando = true;
  const texto = el('p', {});
  const ganho = el('small', { id: 'ganho' });
  const tirar = el('button', { type: 'button', class: 'pular', id: 'tirar', aoClicar: () => trocarModo() }, 'Apagar');
  const cancelar = el('button', { type: 'button', class: 'pular', id: 'cancelar-desenho', aoClicar: () => parar() }, 'Cancelar');
  const pronto = el('button', { type: 'button', class: 'forte', id: 'pronto-desenho', aoClicar: () => confirmar() }, 'Pronto');
  const cartao = el('div', { class: 'tutorial papel', id: 'desenho', role: 'status' }, texto, ganho, el('div', {}, cancelar, tirar, pronto));
  cartao.hidden = true;
  o.lugar.prepend(cartao);

  const marcaDoQuarto = (q: ChaveQuarto, cor: number) => ({ quadrado: quadradoDoQuarto(q, 0), lado: LADO_DO_QUARTO, cor });

  function mostrar(): void {
    if (!pedido) return;
    const estado = o.jogo.estado;
    let recado = '';
    let detalhe = '';
    let estrada: readonly EnderecoQuadrado[] = [];
    let marcas: { quadrado: EnderecoQuadrado; lado: number; cor: number }[] = [];
    if (pedido.o === 'setor') {
      recado = `Arraste o dedo para marcar a área: ${NOME_DO_TIPO[pedido.tipo].toLowerCase()}. Dois dedos andam com o mapa.`;
      detalhe = `${quartos.size} ${quartos.size === 1 ? 'pedaço' : 'pedaços'}`;
      marcas = [...quartos].map((q) => marcaDoQuarto(q, 0xfbf5e8));
    } else if (pedido.o === 'estrada') {
      const alvos = [...quadrados.values()];
      if (tirando) {
        recado = 'Arraste sobre a estrada que quer tirar. Volta metade.';
        const minhas = alvos.filter((q) => estado.campo?.estradas.includes(`${q.x},${q.y}`));
        detalhe = `${minhas.length} quadrados · volta ${numero((minhas.length * PRECO_DA_ESTRADA) / 2)}`;
        marcas = minhas.map((quadrado) => ({ quadrado, lado: 1, cor: 0xc4483a }));
      } else {
        const previa = o.regras.previaDaEstrada(estado, alvos);
        recado = 'Arraste o dedo a partir da estrada da caminhonete. Dois dedos andam com o mapa.';
        const ganhos = previa.setores
          .filter((s) => s.depois > s.antes)
          .map((s) => `${nomeDoSetor(estado.campo!.setores.find((c) => c.id === s.id)!)} +${s.depois}%`);
        detalhe = previa.quadrados.length
          ? `${previa.quadrados.length} quadrados · ${numero(previa.custo)} moedas${previa.plantas ? ` · tira ${previa.plantas} plantas (a semente volta)` : ''}. ${ganhos.length ? ganhos.slice(0, 4).join(' · ') : previa.soltos ? 'Não chega na casa: comece na estrada da caminhonete' : 'Ainda nenhuma área ganha'}${ganhos.length && previa.soltos ? `. Cortada: ${previa.soltos} não ${previa.soltos === 1 ? 'chega' : 'chegam'} na casa. Desvie da caixa, árvore ou prédio` : ''}`
          : 'O ganho de cada área aparece aqui antes de confirmar';
        estrada = previa.quadrados;
      }
    } else if (pedido.o === 'limpar') {
      const { plantas, moedas } = o.regras.previaDaLimpeza(estado, [...quartos]);
      recado = 'Marque com o dedo a terra que quer limpar. Só as plantas saem.';
      detalhe = plantas ? `${numero(plantas)} plantas saem · voltam ${numero(moedas)} moedas de semente` : 'Dois dedos andam com o mapa';
      marcas = [...quartos].map((q) => marcaDoQuarto(q, 0xc4483a));
    } else if (pedido.o === 'arvore') {
      recado = `Toque onde a ${NOME_DA_ARVORE[pedido.arvore]} vai. Ocupa 2 x 2, sem planta.`;
      detalhe = `Cada muda: ${numero(DADOS_DAS_ARVORES[pedido.arvore].muda)} moedas`;
    }
    escrever(texto, recado);
    escrever(ganho, detalhe);
    tirar.hidden = !(pedido.o === 'estrada' && estado.campo?.estradas.length);
    escrever(tirar, tirando ? 'Desenhar' : 'Apagar');
    escrever(pronto, tirando ? 'Tirar' : pedido.o === 'estrada' ? 'Abrir estrada' : pedido.o === 'limpar' ? 'Limpar' : 'Pronto');
    cancelar.hidden = pedido.o === 'arvore';
    // Na estrada a cor das áreas só atrapalha: o ganho de cada uma já está escrito no cartão.
    o.mundo.campo({ traco, marcas, estrada, setores: pedido.o === 'setor' });
  }

  function traco(quadrado: EnderecoQuadrado, comeco: boolean): void {
    if (!pedido) return;
    if (pedido.o === 'setor' || pedido.o === 'limpar') {
      const { chave } = quartoDe(quadrado);
      if (pedido.o === 'limpar' && !o.regras.eDoJogador(o.jogo.estado, quadrado)) return;
      if (comeco) marcando = !quartos.has(chave);
      if (marcando === quartos.has(chave)) return;
      if (marcando) quartos.add(chave);
      else quartos.delete(chave);
    } else if (pedido.o === 'estrada') {
      const chave = `${quadrado.x},${quadrado.y}`;
      if (comeco) marcando = !quadrados.has(chave);
      if (marcando === quadrados.has(chave)) return;
      if (marcando) quadrados.set(chave, quadrado);
      else quadrados.delete(chave);
    } else if (comeco) {
      // O dedo marca o meio; a árvore pega o canto de cima.
      o.fazer({ tipo: 'plantarArvore', em: o.hora(), arvore: pedido.arvore, quadrado });
    } else return;
    mostrar();
  }

  function trocarModo(): void {
    tirando = !tirando;
    quadrados.clear();
    quartos.clear();
    mostrar();
  }

  function confirmar(): void {
    const atual = pedido;
    if (!atual) return;
    if (atual.o === 'setor' && quartos.size) {
      const lista = [...quartos];
      if (atual.id === undefined) {
        if (!o.fazer({ tipo: 'criarSetor', em: o.hora(), setor: atual.tipo, quartos: lista })) return;
        const novo = o.jogo.estado.campo!.setores.at(-1)!;
        parar();
        return o.aoCriarSetor(novo.id);
      }
      if (!o.fazer({ tipo: 'mudarSetor', em: o.hora(), setor: atual.id, quartos: lista })) return;
      parar();
      return o.aoCriarSetor(atual.id);
    }
    if (atual.o === 'limpar') {
      const lista = [...quartos];
      parar();
      return lista.length ? o.reorganizar({ tipo: 'arrancarPlantas', em: o.hora(), quartos: lista }) : undefined;
    }
    if (atual.o === 'estrada' && quadrados.size) {
      const alvos = [...quadrados.values()];
      if (!o.fazer({ tipo: tirando ? 'tirarEstrada' : 'abrirEstrada', em: o.hora(), alvos })) return;
    }
    parar();
  }

  function parar(): void {
    if (!pedido) return;
    pedido = null;
    cartao.hidden = true;
    o.mundo.campo(null);
    o.aoMudar();
  }

  return {
    cartao,
    get ativo() {
      return pedido !== null;
    },
    get agora() {
      return pedido && { pedido, marcado: quartos.size + quadrados.size > 0 };
    },
    comecar(novo: PedidoDeDesenho): void {
      parar();
      pedido = novo;
      quartos.clear();
      quadrados.clear();
      tirando = false;
      if (novo.o === 'setor' && novo.id !== undefined) for (const q of o.jogo.estado.campo!.setores.find((s) => s.id === novo.id)!.quartos) quartos.add(q);
      cartao.hidden = false;
      mostrar();
      o.aoMudar();
    },
    parar,
    conferir: mostrar,
  };
}

/** Quem está parado por não ter serviço. */
export function semServico(estado: Estado): number[] {
  return (estado.gente?.ajudantes ?? []).flatMap((a, i) => (a.funcao === null ? [i] : []));
}
