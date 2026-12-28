import {
  CORES_DE_SETOR,
  LADO_DO_QUARTO,
  QUARTOS,
  quadradoDoQuarto,
  tempoDeJogo,
  type Acao,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type GargaloDoSetor,
  type IdCultura,
  type IdFuncao,
  type IdLugar,
  type IdPredio,
  type Jogo,
  type Mundo,
  type Regras,
  type Setor,
  type TipoDeSetor,
} from '../contratos';
import { DADOS_DAS_ARVORES, PRECO_DA_ESTRADA } from '../dados';
import { COR_DO_SETOR } from '../mundo/campo';
import { NOME_DO_PREDIO, quartoDe } from './bichos';
import { botaoDePreco, comTira, ficha, linha, moldura, type OpcoesDoPainel } from './compras';
import { fichaDaPessoa } from './gente';
import { el, escrever } from './elementos';
import { icone, type NomeDoIcone } from './icones';
import { numero } from './textos';

/**
 * O CAMPO NA TELA (Etapa 5): a aba "Campo", o painel do setor, o do pomar e o jeito de desenhar no mapa
 * (setor, estrada, árvore e curral novo).
 */
export type PedidoDeDesenho =
  | { readonly o: 'setor'; readonly tipo: TipoDeSetor; readonly id?: number }
  | { readonly o: 'estrada' }
  | { readonly o: 'quintal' }
  | { readonly o: 'limpar' }
  | { readonly o: 'arvore'; readonly arvore: 'laranja' | 'banana' }
  | { readonly o: 'lugar'; readonly lugar: IdLugar };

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
  modoDoSetor(id: number, modo?: 'juntar' | 'trazer'): void;
}

const NOME_DO_TIPO: Record<TipoDeSetor, string> = { horta: 'Horta', pomar: 'Pomar', pasto: 'Pasto' };
const ICONE_DO_TIPO: Record<TipoDeSetor, NomeDoIcone> = { horta: 'alface', pomar: 'laranja', pasto: 'leite' };
const ICONE_DO_PREDIO: Record<IdPredio, NomeDoIcone> = { paiol: 'paiol', alojamento: 'casa', esterqueira: 'adubo' };
const NOME_DA_ARVORE = { laranja: 'laranjeira', banana: 'bananeira' } as const;
const GARGALO: Record<GargaloDoSetor, string> = {
  andando: 'Tudo andando',
  semAjudantes: 'Ninguém trabalha aqui',
  maosParaColher: 'Faltam mãos para colher',
  maosParaPlantar: 'Faltam mãos para plantar',
  semDinheiro: 'Faltam moedas para o salário ou a semente',
  paiolCheio: 'Paiol cheio',
  faltaAdubo: 'Falta adubo',
  semEstrada: 'Sem estrada',
  semArvores: 'Sem árvores: plante no pomar',
};
/** Na aba "Casa": o quintal que cresce e os prédios que mudam de lugar. */
export function linhasDoQuintal(o: OpcoesDoPainel): HTMLElement[] {
  const s = o.regras.situacaoDaSede(o.estado);
  if (!s) return [];
  const n = s.quintal.length;
  return [
    linha('lote', n ? `Quintal · mais ${n} ${n === 1 ? 'pedaço' : 'pedaços'}` : 'Quintal maior', `Junta terra sua ao terreno da casa, para caber mais prédio. ${numero(o.regras.precoDoQuintal(o.estado, 1))} moedas o próximo`, botao('Escolher', 'quintal', () => o.campo.desenhar({ o: 'quintal' }), true)),
    ...s.predios.map(({ id, fora }) =>
      linha(
        ICONE_DO_PREDIO[id],
        NOME_DO_PREDIO[id],
        fora ? 'Fora do lugar de sempre' : 'Dá para levar para outro lugar, de graça',
        el('div', { class: 'mais-menos' }, fora ? botao('Voltar', `voltar-${id}`, () => void o.campo.fazer({ tipo: 'mudarPredio', em: o.hora(), predio: id, canto: null })) : null, botao('Mudar', `mudar-${id}`, () => o.campo.mudarPredio(id))),
      ),
    ),
  ];
}

export const nomeDoSetor = (s: Setor): string => s.nome || `${NOME_DO_TIPO[s.tipo]} ${s.id}`;
export const iconeDoSetor = (s: Setor): NomeDoIcone => (s.tipo === 'horta' ? s.cultura : ICONE_DO_TIPO[s.tipo]);
export const corDoSetor = (s: Setor): string => css(COR_DO_SETOR[s.cor % COR_DO_SETOR.length]!);
const css = (cor: number): string => `#${cor.toString(16).padStart(6, '0')}`;

const botao = (texto: string, chave: string, aoClicar: () => void, forte = false): HTMLButtonElement =>
  el('button', { type: 'button', class: forte ? 'forte' : 'trocar', 'data-foco': chave, 'data-campo': chave, aoClicar }, texto);

const agora = (o: OpcoesDoPainel) => tempoDeJogo(o.estado.relogio, o.hora());

// ---------------------------------------------------------------- aba "Campo"
/** As áreas que já existem e as três que dá para criar. */
function linhasDasAreas(o: OpcoesDoPainel): HTMLElement[] {
  const linhas: HTMLElement[] = [];
  for (const setor of o.estado.campo!.setores) {
    const p = o.regras.painelDoSetor(o.estado, setor.id, agora(o));
    if (!p) continue;
    const abrir = botao('Abrir', `setor-${setor.id}`, () => o.campo.abrirSetor(setor.id));
    const uma = linha(iconeDoSetor(setor), nomeDoSetor(setor), GARGALO[p.gargalo], abrir);
    uma.style.boxShadow = `inset 4px 0 0 ${css(COR_DO_SETOR[setor.cor % COR_DO_SETOR.length]!)}`;
    linhas.push(uma);
  }
  const novos = el('div', { class: 'dupla' }, botao('Horta', 'novo-horta', () => o.campo.desenhar({ o: 'setor', tipo: 'horta' })), botao('Pomar', 'novo-pomar', () => o.campo.desenhar({ o: 'setor', tipo: 'pomar' })));
  linhas.push(linha('setor', 'Nova área', 'Horta: planta, rega e colhe. Pomar: só colhe as árvores que você plantou', novos));
  return linhas;
}

/** Para redesenhar a fazenda: arrumar, parar, limpar e começar de novo. Tudo volta com Desfazer. */
function linhasDeReorganizar(o: OpcoesDoPainel): HTMLElement[] {
  const { setores } = o.estado.campo!;
  const gente = o.estado.gente?.ajudantes ?? [];
  const daTerra = gente.filter((a) => a.funcao === 'plantar' || a.funcao === 'colher' || a.funcao === 'limpar' || a.funcao === 'trator').length;
  const parados = gente.filter((a) => a.funcao === null).length;
  const quartos = setores.flatMap((s) => s.quartos);
  const repetidos = quartos.length - new Set(quartos).size;
  const linhas: HTMLElement[] = [];
  if (repetidos) linhas.push(el('p', { class: 'gargalo parado', id: 'repetidas' }, `${setores.length} áreas, e ${numero(repetidos)} pedaços estão em mais de uma.`));
  if (parados && setores.length) linhas.push(linha('livre', 'Repartir as pessoas', `${numero(parados)} sem serviço vão para as áreas, onde faz mais falta`, botao('Repartir', 'repartir', () => o.campo.reorganizar({ tipo: 'repartirPessoas', em: o.hora() }), true)));
  if (daTerra) linhas.push(linha('setor', setores.length ? 'Arrumar para mim' : 'Criar áreas para mim', 'Junta o que é vizinho e igual, sem uma por cima da outra, e reparte as pessoas', botao('Arrumar', 'arrumar', () => o.campo.reorganizar({ tipo: 'arrumarSetores', em: o.hora() }), !parados)));
  linhas.push(
    el(
      'div',
      { class: 'tres reorganizar' },
      daTerra ? botao('Parar todos', 'parar-todos', () => o.campo.reorganizar({ tipo: 'pararTodos', em: o.hora() })) : null,
      botao('Limpar a terra', 'limpar-terra', () => o.campo.desenhar({ o: 'limpar' })),
      setores.length ? botao('Apagar áreas', 'apagar-todas', () => o.campo.reorganizar({ tipo: 'apagarSetores', em: o.hora() })) : null,
    ),
  );
  return linhas;
}

/** O botão "Áreas" da pausa: com esta lista aberta, a terra ganha a cor de cada uma. */
export function painelDasAreas(o: OpcoesDoPainel): HTMLElement | null {
  return o.estado.campo ? moldura('Áreas', o, ...linhasDeReorganizar(o), ...linhasDasAreas(o)) : null;
}

/** Fazenda de um lote e sem ajudante ainda não precisa mandar em áreas. */
export const mandaNoCampo = (estado: Estado): boolean => Boolean(estado.campo && (estado.gente || estado.campo.setores.length || Object.keys(estado.lotes).length > 1));

export function linhasDoCampo(o: OpcoesDoPainel): HTMLElement[] {
  const campo = o.estado.campo;
  const s = o.regras.situacaoDoCampo(o.estado);
  if (!campo || !s || !mandaNoCampo(o.estado)) return [];
  const linhas: HTMLElement[] = [];

  if (campo.setores.length) linhas.push(linha('setor', 'Áreas da fazenda', 'Veja de longe e toque numa placa', botao('Ver de longe', 'longe', o.campo.verDeLonge, true)));
  linhas.push(...linhasDasAreas(o));

  const temEstrada = campo.estradas.length > 0;
  linhas.push(
    linha('estrada', 'Estrada', temEstrada ? 'Área na estrada rende mais' : `Liga a casa às áreas: elas rendem até 40% mais. ${numero(PRECO_DA_ESTRADA)} por quadrado`, botao('Desenhar', 'estrada', () => o.campo.desenhar({ o: 'estrada' }), true)),
  );

  linhas.push(linha('trator', `Trator${campo.tratores.length ? ` · ${campo.tratores.length}` : ''}`, s.temEstrada ? 'Um ajudante dirige e faz o serviço de 4' : 'Precisa de estrada ligada à casa', botaoDePreco(s.precoDoTrator, 'Comprar trator', o, () => o.campo.comprar({ tipo: 'comprarTrator', em: o.hora() }, 'O trator chegou! Abra uma área na estrada e ponha um motorista.'))));
  campo.tratores.forEach((nivel, trator) => {
    linhas.push(linha('trator', `Trator ${trator + 1} · nível ${nivel + 1}`, 'Melhorar: anda mais rápido', botaoDePreco(s.precoDoNivelDoTrator[trator]!, `Melhorar trator ${trator + 1}`, o, () => o.campo.comprar({ tipo: 'melhorarTrator', em: o.hora(), trator }, 'O trator ficou melhor.'))));
  });
  if (s.precoDaCarreta !== null) {
    linhas.push(linha('caminhonete', 'Carreta', 'Vende ao mesmo tempo que a caminhonete, pela estrada', botaoDePreco(s.precoDaCarreta, 'Comprar carreta', o, () => o.campo.comprar({ tipo: 'comprarCarreta', em: o.hora() }, 'A carreta chegou! Ela espera na estrada.'))));
  } else if (s.precoDoNivelDaCarreta !== null) {
    linhas.push(linha('caminhonete', `Carreta · nível ${campo.carreta! + 1}`, 'Melhorar: volta mais cedo', botaoDePreco(s.precoDoNivelDaCarreta, 'Melhorar carreta', o, () => o.campo.comprar({ tipo: 'melhorarCarreta', em: o.hora() }, 'A carreta ficou melhor.'))));
  }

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
    linhas.push(linha(lugar === 'curral' ? 'leite' : 'trufa', `Outro ${nome.toLowerCase()}`, 'Em outro lugar da fazenda', botaoDePreco(preco, `Outro ${nome.toLowerCase()}`, o, () => o.campo.desenhar({ o: 'lugar', lugar }))));
  }
  if (s.precoDaEsterqueira !== null) {
    linhas.push(linha('adubo', `Esterqueira · nível ${(b.esterqueira ?? 0) + 1}`, 'Faz o adubo mais depressa', botaoDePreco(s.precoDaEsterqueira, 'Aumentar a esterqueira', o, () => o.campo.comprar({ tipo: 'melhorarEsterqueira', em: o.hora() }, 'Esterqueira maior.'))));
  }
  return linhas;
}

// ---------------------------------------------------------------- painel do setor
export function painelDoSetorNaTela(id: number, o: OpcoesDoPainel, modo?: 'juntar' | 'trazer'): HTMLElement | null {
  const p = o.regras.painelDoSetor(o.estado, id, agora(o));
  if (!p || !o.estado.campo) return null;
  const { setor } = p;
  const { setores } = o.estado.campo;
  const tira = (painel: HTMLElement) => comTira(painel, 'areas', setores.map((s) => ({ chave: `ir-${s.id}`, desenho: iconeDoSetor(s), nome: nomeDoSetor(s), cor: corDoSetor(s), marcada: s.id === id, aoClicar: () => o.campo.abrirSetor(s.id) })));
  const gente = o.estado.gente?.ajudantes ?? [];
  if (modo) {
    const pronto = botao('Pronto', 'fim-do-modo', () => o.campo.modoDoSetor(id), true);
    if (modo === 'juntar') {
      const outras = setores.filter((s) => s !== setor && s.tipo === setor.tipo);
      return moldura(nomeDoSetor(setor), o, el('p', { class: 'pergunta' }, 'Juntar com qual? A terra e as pessoas dela vêm para cá.'), el('div', { class: 'fichas' }, ...outras.map((s) => ficha({ chave: `juntar-${s.id}`, desenho: iconeDoSetor(s), nome: nomeDoSetor(s), cor: corDoSetor(s), aoClicar: () => void o.campo.fazer({ tipo: 'juntarSetores', em: o.hora(), setor: id, com: s.id }) }))), pronto);
    }
    // Quem está sem serviço vem primeiro.
    const fora = gente.flatMap((a, i) => (a.setor === id || a.funcao === 'galinhas' || a.funcao === 'vender' || a.funcao === 'fabrica' ? [] : [i])).sort((a, b) => Number(gente[a]!.funcao !== null) - Number(gente[b]!.funcao !== null));
    return moldura(nomeDoSetor(setor), o, el('p', { class: 'pergunta' }, 'Quem vem para cá? Cada um mantém o serviço que já faz.'), el('div', { class: 'fichas' }, ...fora.map((i) => ficha(fichaDaPessoa(o, i, () => void o.campo.fazer({ tipo: 'mandarParaSetor', em: o.hora(), ajudante: i, setor: id }))))), pronto);
  }
  const situacao = o.regras.situacaoDoCampo(o.estado)!;
  const resumo = el('p', { class: 'gargalo' + (p.gargalo === 'andando' ? '' : ' parado'), id: 'gargalo' }, GARGALO[p.gargalo]);
  const conta = el('p', { class: 'conta-do-setor' }, `Uns ${numero(Math.round(p.porMinuto))} por minuto · ${p.bonus ? `estrada +${p.bonus}%` : 'sem estrada'} · ${setor.tipo === 'pomar' ? `${numero(p.arvores)} árvores` : `${numero(p.plantadas)} de ${numero(p.casas)} plantados`}`);
  const linhas: HTMLElement[] = [resumo, conta];

  if (setor.tipo !== 'pasto') {
    const funcoes: IdFuncao[] = setor.tipo === 'pomar' ? ['colher'] : ['colher', 'plantar', 'limpar', ...(situacao.precoDoTrator && o.estado.campo.tratores.length ? (['trator'] as const) : [])];
    const nomes: Partial<Record<IdFuncao, readonly [NomeDoIcone, string]>> = { colher: ['cesto', 'Colher'], plantar: ['semente', 'Plantar'], limpar: ['foice', 'Limpar'], trator: ['trator', 'Trator'] };
    for (const funcao of funcoes) {
      const [desenho, nome] = nomes[funcao]!;
      const n = p.porFuncao[funcao] ?? 0;
      const muda = (quanto: 1 | -1) => () => void o.campo.fazer({ tipo: 'ajudanteNoSetor', em: o.hora(), setor: id, funcao, muda: quanto });
      const menos = botao('−', `menos-${funcao}`, muda(-1));
      menos.setAttribute('aria-label', `Tirar um de ${nome.toLowerCase()}`);
      if (!n) menos.setAttribute('disabled', '');
      const mais = botao('+', `mais-${funcao}`, muda(1));
      mais.setAttribute('aria-label', `Pôr mais um para ${nome.toLowerCase()}`);
      linhas.push(linha(desenho, nome, `${n} ${n === 1 ? 'ajudante' : 'ajudantes'}`, el('div', { class: 'mais-menos' }, menos, mais)));
    }
    linhas.push(botao('O jogo escolhe', 'escolher', () => void o.campo.fazer({ tipo: 'escolherNoSetor', em: o.hora(), setor: id }), true));
  }
  if (setor.tipo !== 'pasto' && gente.length) {
    const daqui = gente.flatMap((a, i) => (a.setor === id ? [i] : []));
    linhas.push(el('div', { class: 'fichas', role: 'group', 'aria-label': 'Quem trabalha aqui' }, ...daqui.map((i) => ficha(fichaDaPessoa(o, i, () => o.aoVerAjudante(i)))), ficha({ chave: 'trazer', desenho: 'melhorar', nome: 'Trazer', aoClicar: () => o.campo.modoDoSetor(id, 'trazer') })));
  }
  if (setor.tipo === 'horta') {
    const culturas = [...o.regras.casaLibera(o.estado.casa).culturas, ...(o.estado.negocio?.licencas ?? [])];
    linhas.push(
      el(
        'div',
        { class: 'culturas-do-setor', role: 'group', 'aria-label': 'O que plantar aqui' },
        ...[...new Set<IdCultura>(culturas)].map((c) =>
          el('button', { type: 'button', class: 'trocar', 'data-foco': `cultura-${c}`, 'data-campo': `cultura-${c}`, 'aria-label': `Plantar ${c}`, 'aria-pressed': String(c === setor.cultura), aoClicar: () => void o.campo.fazer({ tipo: 'mudarSetor', em: o.hora(), setor: id, cultura: c }) }, icone(c)),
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
    } else if (pedido.o === 'quintal') {
      const meus = estado.sede?.quintal ?? [];
      const n = quartos.size;
      if (tirando) {
        recado = 'Toque nos pedaços do quintal que voltam a ser de plantar. Volta metade.';
        detalhe = `${n} ${n === 1 ? 'pedaço' : 'pedaços'}`;
        marcas = [...meus.filter((q) => !quartos.has(q)).map((q) => marcaDoQuarto(q, 0x6fa84a)), ...[...quartos].map((q) => marcaDoQuarto(q, 0xc4483a))];
      } else {
        recado = 'Toque nos pedaços verdes que vão virar quintal. O que está plantado sai, e a semente volta.';
        detalhe = n ? `${n} ${n === 1 ? 'pedaço' : 'pedaços'} · ${numero(o.regras.precoDoQuintal(estado, n))} moedas` : `O próximo custa ${numero(o.regras.precoDoQuintal(estado, 1))} moedas`;
        const marcados = [...quartos];
        const podem = Object.values(estado.lotes).flatMap((l) => (l.dono ? QUARTOS.map((q): ChaveQuarto => `${l.x},${l.y}:${q}`) : [])).filter((q) => !quartos.has(q) && o.regras.podeQuintal(estado, q, marcados));
        marcas = [...podem.map((q) => marcaDoQuarto(q, 0x6fa84a)), ...marcados.map((q) => marcaDoQuarto(q, 0xefc65f))];
      }
    } else if (pedido.o === 'arvore') {
      recado = `Toque onde a ${NOME_DA_ARVORE[pedido.arvore]} vai. Ocupa 2 x 2, sem planta.`;
      detalhe = `Cada muda: ${numero(DADOS_DAS_ARVORES[pedido.arvore].muda)} moedas`;
    } else {
      recado = `Toque num pedaço vazio para o novo ${pedido.lugar}.`;
    }
    escrever(texto, recado);
    escrever(ganho, detalhe);
    tirar.hidden = !(pedido.o === 'estrada' ? estado.campo?.estradas.length : pedido.o === 'quintal' && estado.sede?.quintal.length);
    escrever(tirar, tirando ? (pedido.o === 'quintal' ? 'Aumentar' : 'Desenhar') : 'Apagar');
    escrever(pronto, tirando ? 'Tirar' : pedido.o === 'estrada' ? 'Abrir estrada' : pedido.o === 'quintal' ? 'Aumentar' : pedido.o === 'limpar' ? 'Limpar' : 'Pronto');
    cancelar.hidden = pedido.o === 'arvore' || pedido.o === 'lugar';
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
    } else if (pedido.o === 'quintal') {
      const { chave } = quartoDe(quadrado);
      if (comeco) marcando = !quartos.has(chave);
      if (marcando === quartos.has(chave)) return;
      if (!marcando) {
        quartos.delete(chave);
        // Tirado um do meio, o que só encostava nele sai junto.
        if (!tirando) for (const q of [...quartos]) if (!o.regras.podeQuintal(o.jogo.estado, q, [...quartos].filter((v) => v !== q))) quartos.delete(q);
      } else if (tirando ? o.jogo.estado.sede?.quintal.includes(chave) : o.regras.podeQuintal(o.jogo.estado, chave, [...quartos])) quartos.add(chave);
      else return;
    } else if (pedido.o === 'estrada') {
      const chave = `${quadrado.x},${quadrado.y}`;
      if (comeco) marcando = !quadrados.has(chave);
      if (marcando === quadrados.has(chave)) return;
      if (marcando) quadrados.set(chave, quadrado);
      else quadrados.delete(chave);
    } else if (comeco) {
      if (pedido.o === 'arvore') {
        // O dedo marca o meio; a árvore pega o canto de cima.
        o.fazer({ tipo: 'plantarArvore', em: o.hora(), arvore: pedido.arvore, quadrado });
      } else if (o.fazer({ tipo: 'porOutroLugar', em: o.hora(), lugar: pedido.lugar, quarto: quartoDe(quadrado).chave })) return parar();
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
    if (atual.o === 'quintal' && quartos.size && !o.fazer({ tipo: tirando ? 'tirarQuintal' : 'aumentarQuintal', em: o.hora(), quartos: [...quartos] })) return;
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

/** Quem está parado por não ter serviço, e o setor em que ele ajudaria mais. */
export function semServico(estado: Estado): number[] {
  return (estado.gente?.ajudantes ?? []).flatMap((a, i) => (a.funcao === null ? [i] : []));
}

export function ondeAjudar(regras: Regras, estado: Estado, agora_: ReturnType<typeof tempoDeJogo>): { setor: number; funcao: IdFuncao } | null {
  const paineis = (estado.campo?.setores ?? []).map((s) => regras.painelDoSetor(estado, s.id, agora_)!).filter(Boolean);
  const com = (g: GargaloDoSetor, funcao: IdFuncao) => paineis.filter((p) => p.gargalo === g).sort((a, b) => b.casas - a.casas).map((p) => ({ setor: p.setor.id, funcao }))[0];
  return com('maosParaColher', 'colher') ?? com('semAjudantes', 'colher') ?? com('maosParaPlantar', 'plantar') ?? null;
}
