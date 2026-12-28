import { FUNCOES, nomeDoAjudante, paradoSemMoeda, type Ajudante, type Evento, type Regras, type TempoDeJogo, type ChaveQuarto, type Estado, type IdCultura, type IdFuncao, type Jogo, type Mundo, tempoDeJogo } from '../contratos';
import { LIMITES_DE_VENDA, SALARIO, SEGUNDOS_DA_TAREFA } from '../dados';
import { botaoDePreco, comTira, ficha, linha, moldura, type Ficha, type OpcoesDoPainel } from './compras';
import { corDoSetor, iconeDoSetor, nomeDoSetor } from './campo';
import { el } from './elementos';
import { detalheDaSemente, fichaEmIcones } from './ficha';
import { icone, type NomeDoIcone } from './icones';
import { NOME_DA_CULTURA, duracao, numero } from './textos';

/**
 * A GENTE NA TELA
 *
 * O painel de cada ajudante (função, área e pressa), as linhas de contratar no painel da casa, a pintura
 * da área com o dedo e o resumo de quem voltou depois de um tempo. Toda ação passa pelo desfazer.
 */

export { nomeDoAjudante };

/** Uma moeda por tarefa que rende: quem está descansando não recebe. */
export const POR_MINUTO = (SALARIO * 60) / SEGUNDOS_DA_TAREFA;
export const SOBRE_O_SALARIO = `Ganha ${POR_MINUTO} moedas por minuto de trabalho. Só recebe enquanto trabalha.`;
export const parado = (a: Ajudante, estado: Estado): boolean => paradoSemMoeda(a, estado.moedas, SALARIO);

export const NOME_DA_FUNCAO: Record<IdFuncao, string> = { limpar: 'Limpar', plantar: 'Plantar', colher: 'Colher', galinhas: 'Galinhas', vender: 'Vender', trator: 'Trator', fabrica: 'Fábrica' };
export const ICONE_DA_FUNCAO: Record<IdFuncao, NomeDoIcone> = { limpar: 'foice', plantar: 'semente', colher: 'cesto', galinhas: 'galinha', vender: 'caminhonete', trator: 'trator', fabrica: 'fabrica' };

function oQueFaz(a: Ajudante, estado: Estado, regras: Regras): string {
  if (a.funcao === null) return 'Sem serviço ainda';
  if (parado(a, estado)) return 'Parado: faltam moedas para o salário';
  if (semSemente(a, estado, regras)) return 'Parado: sem moeda livre para a semente';
  if (!a.tarefa && a.funcao === 'fabrica') return !estado.industria?.fabricas.length ? 'Descansando: ainda não há fábrica' : estado.industria.fabricas.every((f) => f.reserva === null) ? 'Descansando: diga o que as fábricas podem usar' : 'De olho nas fábricas: nada para pôr agora';
  if (!a.tarefa) return 'Descansando: nada para fazer agora';
  return {
    trator: 'No trator: prepara, planta e colhe em faixas',
    limpar: 'Limpando e preparando a terra',
    plantar: `Plantando ${NOME_DA_CULTURA[a.cultura].toLowerCase()}`,
    colher: estado.negocio ? 'Colhendo e levando ao paiol' : 'Colhendo para o cesto',
    galinhas: estado.bichos ? 'Cuidando dos bichos' : 'Cuidando das galinhas',
    vender: 'Cuidando das vendas',
    fabrica: 'Pondo na fila das fábricas o que rende mais',
  }[a.funcao];
}

function termina(a: Ajudante, { estado, hora }: OpcoesDoPainel): string {
  const falta = a.terminaEm - tempoDeJogo(estado.relogio, hora());
  return a.tarefa && falta > 0 ? `: termina em ${duracao(falta)}` : '';
}

/** Uma ficha por pessoa: o desenho é o serviço dela. */
export const fichaDaPessoa = (o: OpcoesDoPainel, i: number, aoClicar: () => void, marcada?: boolean): Ficha => {
  const a = o.estado.gente!.ajudantes[i]!;
  return { chave: `pessoa-${i}`, desenho: a.funcao ? ICONE_DA_FUNCAO[a.funcao] : 'livre', nome: nomeDoAjudante(o.estado, i), alerta: a.funcao === null || parado(a, o.estado), aoClicar, ...(marcada !== undefined && { marcada }) };
};

/** O motivo, em poucas palavras, de quem está parado de verdade; descansar por um instante não conta. */
export function motivoDeParado(a: Ajudante, estado: Estado, regras: Regras): string | null {
  if (a.funcao === null) return 'Sem serviço';
  if (parado(a, estado)) return 'Faltam moedas para o salário';
  return semSemente(a, estado, regras) ? 'Sem moeda para a semente' : null;
}

/** Quem planta não mexe no salário guardado para comprar semente cara. */
const semSemente = (a: Ajudante, estado: Estado, regras: Regras): boolean =>
  !a.tarefa && a.funcao === 'plantar' && !(estado.sementes[a.cultura] ?? 0) && regras.precoDaSemente(a.cultura) > Math.max(regras.precoDaSemente('alface'), estado.moedas - regras.reservado(estado));

/** Na Loja: contratar mais um e o alojamento. */
export function linhasDaGente(o: OpcoesDoPainel): HTMLElement[] {
  const situacao = o.regras.situacaoDaGente(o.estado);
  const ajudantes = o.estado.gente?.ajudantes ?? [];
  if (!situacao) return [];
  const linhas: HTMLElement[] = [];
  if (situacao.precoDoAjudante !== null) {
    linhas.push(linha('livre', ajudantes.length ? 'Mais um ajudante' : 'Um ajudante', SOBRE_O_SALARIO, botaoDePreco(situacao.precoDoAjudante, 'Contratar ajudante', o, o.aoContratar)));
  }
  if (situacao.precoDoAlojamento !== null) {
    linhas.push(linha('casa', 'Alojamento', 'Cabem mais dois ajudantes', botaoDePreco(situacao.precoDoAlojamento, 'Fazer alojamento', o, o.aoAlojar)));
  }
  return linhas;
}

export function painelDoAjudante(i: number, o: OpcoesDoPainel): HTMLElement | null {
  const a = o.estado.gente?.ajudantes[i];
  if (!a) return null;
  const escolha = (chave: string, desenho: NomeDoIcone, nome: string, marcada: boolean, aoClicar: () => void) =>
    el(
      'button',
      { type: 'button', class: 'escolha', 'data-escolha': chave, 'data-foco': chave, 'aria-pressed': String(marcada), aoClicar },
      icone(desenho),
      el('span', {}, nome),
    );
  const funcoes = el(
    'div',
    { class: 'escolhas', role: 'group', 'aria-label': 'Serviço' },
    // O trator se escolhe no painel do setor, que é onde ele anda.
    ...FUNCOES.filter((f) => (f !== 'trator' || a.funcao === 'trator') && (f !== 'fabrica' || a.funcao === 'fabrica' || !!o.estado.industria?.fabricas.length)).map((f) => escolha(f, ICONE_DA_FUNCAO[f], f === 'galinhas' && o.estado.bichos ? 'Bichos' : NOME_DA_FUNCAO[f], a.funcao === f, () => o.aoDarFuncao(i, f))),
  );
  const sem = parado(a, o.estado);
  const partes: HTMLElement[] = [
    el('p', { class: sem ? 'fazendo sem-salario' : 'fazendo' }, oQueFaz(a, o.estado, o.regras) + (sem ? '. Venda a colheita e volta sozinho.' : termina(a, o))),
    el('p', { class: 'salario' }, SOBRE_O_SALARIO),
    funcoes,
  ];
  const bichos = o.estado.bichos;
  if (bichos && a.funcao === 'plantar' && Object.keys(bichos.lugares).length) {
    const aduba = a.aduba === true;
    partes.push(linha('adubo', 'Adubar junto', 'Usa o adubo da esterqueira ao regar', el('button', { type: 'button', class: aduba ? 'forte' : 'trocar', id: 'adubar-junto', 'data-foco': 'adubar', 'aria-pressed': String(aduba), aoClicar: () => o.aoDeixarAdubar(i, !aduba) }, aduba ? 'Ligado' : 'Ligar')));
  }
  if (a.funcao === 'plantar') {
    const agora = tempoDeJogo(o.estado.relogio, o.hora());
    const fichaDe = (c: IdCultura) => o.regras.fichaDaCultura(o.estado, c, agora);
    partes.push(
      el('p', { class: 'detalhe' }, detalheDaSemente(NOME_DA_CULTURA[a.cultura], fichaDe(a.cultura), (o.estado.bichos?.adubo ?? 0) > 0)),
      el(
        'div',
        { class: 'escolhas culturas', role: 'group', 'aria-label': 'O que plantar' },
        ...o.regras.culturasLiberadas(o.estado).map((c: IdCultura) => {
          const botao = escolha(c, c, NOME_DA_CULTURA[c], a.cultura === c, () => o.aoDarFuncao(i, 'plantar', c));
          botao.append(fichaEmIcones(fichaDe(c)));
          return botao;
        }),
      ),
    );
  }
  if (a.funcao === 'vender') {
    const onde = o.estado.negocio ? 'paiol' : 'cesto';
    partes.push(
      el('p', { class: 'fazendo' }, o.estado.negocio ? `Entrega os pedidos que o paiol cobre e vende só o que passar de ${a.vendeAcimaDe}% do paiol.` : `Vende o cesto quando ele passar de ${a.vendeAcimaDe}%.`),
      el(
        'div',
        { class: 'escolhas limites', role: 'group', 'aria-label': `Guardar no ${onde} até` },
        ...LIMITES_DE_VENDA.map((n) =>
          el('button', { type: 'button', class: 'escolha', 'data-limite': String(n), 'data-foco': `limite ${n}`, 'aria-pressed': String(a.vendeAcimaDe === n), aoClicar: () => o.aoLimitar(i, n) }, `${n}%`),
        ),
      ),
    );
  }
  const setores = (o.estado.campo?.setores ?? []).filter((v) => v.tipo !== 'pasto');
  const naTerra = a.funcao === 'limpar' || a.funcao === 'plantar' || a.funcao === 'colher';
  // Quem está sem serviço também: um toque na área já põe para trabalhar.
  if (setores.length && (naTerra || a.funcao === null || a.funcao === 'trator')) {
    partes.push(
      el('p', { class: 'pergunta' }, 'Trabalha em qual área?'),
      el('div', { class: 'fichas', role: 'group', 'aria-label': 'Área' }, ...setores.map((v) => ficha({ chave: `area-${v.id}`, desenho: iconeDoSetor(v), nome: nomeDoSetor(v), cor: corDoSetor(v), marcada: a.setor === v.id, aoClicar: () => void o.campo.fazer({ tipo: 'mandarParaSetor', em: o.hora(), ajudante: i, setor: v.id }) }))),
    );
  }
  if (naTerra) {
    const area = a.setor !== undefined ? 'Só dele, fora das áreas' : a.area.length ? `${numero(a.area.length)} ${a.area.length === 1 ? 'pedaço pintado' : 'pedaços pintados'}` : 'A horta perto da casa';
    partes.push(linha('lote', a.setor !== undefined ? 'Outro lugar' : 'Onde trabalha', area, el('button', { type: 'button', class: setores.length ? 'trocar' : 'forte', id: 'pintar-area', 'data-foco': 'pintar', aoClicar: () => o.aoPintar(i) }, 'Pintar')));
  }
  const preco = o.regras.precoDaVelocidade(o.estado, i);
  partes.push(
    preco === null
      ? linha('melhorar', 'Mais depressa', 'Já está no máximo', el('span', { class: 'completo' }, 'Pronto'))
      : linha('melhorar', a.nivel ? `Mais depressa · nível ${a.nivel}` : 'Mais depressa', a.funcao === 'fabrica' ? 'Cuida de uma fábrica a mais de cada vez' : 'Faz um quadrado a mais de cada vez', botaoDePreco(preco, 'Melhorar a pressa', o, () => o.aoAcelerar(i))),
  );
  const painel = moldura(nomeDoAjudante(o.estado, i), o, ...partes);
  // O lápis fica ao lado do nome.
  painel.querySelector('h2')!.after(
    el('button', { type: 'button', class: 'lapis', id: 'trocar-nome', 'data-foco': 'nome', 'aria-label': 'Trocar o nome', title: 'Trocar o nome', aoClicar: () => o.aoRenomear(i) }, icone('lapis')),
  );
  const todos = o.estado.gente!.ajudantes.map((_, n) => fichaDaPessoa(o, n, () => o.aoVerAjudante(n), n === i));
  return comTira(painel, 'pessoas', [...todos, { chave: 'contratar', desenho: 'melhorar', nome: 'Contratar', aoClicar: o.aoVerGente }]);
}

export interface OpcoesDaGenteNaTela {
  readonly jogo: Jogo;
  readonly mundo: Mundo;
  /** Onde ficam os avisos, no alto: embaixo é a terra que se pinta. */
  readonly lugar: HTMLElement;
  hora(): number;
  aoMudarPintura(): void;
  /** Tocou em "Pronto": volta à pessoa. */
  aoPintar(ajudante: number): void;
}

/** A pintura da área: o dedo marca (ou desmarca) quartos até tocar em "Pronto". */
export function criarPintura(o: OpcoesDaGenteNaTela) {
  let quem: number | null = null;
  let marcando = true;
  const texto = el('p', {});
  const cartao = el(
    'div',
    { class: 'tutorial pintura papel', id: 'pintura', role: 'status' },
    texto,
    el('div', {}, el('button', { type: 'button', class: 'forte', id: 'pintura-pronta', aoClicar: () => pronto() }, 'Pronto')),
  );
  cartao.hidden = true;
  o.lugar.prepend(cartao);

  function aoPassar(quarto: ChaveQuarto, comeco: boolean): void {
    const a = quem === null ? undefined : o.jogo.estado.gente?.ajudantes[quem];
    if (!a) return parar();
    const tem = a.area.includes(quarto);
    if (comeco) {
      marcando = !tem;
      o.jogo.comecarGesto(); // a passada inteira se desfaz de uma vez
    }
    if (tem === marcando) return;
    const area = marcando ? [...a.area, quarto] : a.area.filter((q) => q !== quarto);
    o.jogo.executar({ tipo: 'pintarArea', em: o.hora(), ajudante: quem!, area });
  }

  function pronto(): void {
    const de = quem;
    parar();
    if (de !== null) o.aoPintar(de);
  }

  function parar(): void {
    if (quem === null) return;
    quem = null;
    cartao.hidden = true;
    o.mundo.pintar(null);
    o.aoMudarPintura();
  }

  return {
    get ativa() {
      return quem !== null;
    },
    comecar(i: number): void {
      quem = i;
      texto.textContent = `Arraste o dedo pela terra onde ${nomeDoAjudante(o.jogo.estado, i)} vai trabalhar.`;
      cartao.hidden = false;
      o.mundo.pintar({ ajudante: i, aoPassar });
      o.aoMudarPintura();
    },
    parar,
    /** Desfeita a contratação, a pintura acaba. */
    conferir(): void {
      if (quem !== null && !o.jogo.estado.gente?.ajudantes[quem]) parar();
    },
  };
}

/** Quanto tempo sem notícia faz valer um resumo. */
const SUMIDO_MS = 90_000;

const FEZ: Record<IdFuncao, (n: number) => string> = {
  trator: (n) => `fez ${numero(n)} ${n === 1 ? 'faixa' : 'faixas'} de trator`,
  limpar: (n) => `fez ${numero(n)} ${n === 1 ? 'limpeza' : 'limpezas'} de terra`,
  plantar: (n) => `plantou ${numero(n)}`,
  colher: (n) => `colheu ${numero(n)}`,
  galinhas: (n) => `cuidou dos bichos ${numero(n)} ${n === 1 ? 'vez' : 'vezes'}`,
  vender: (n) => `mandou a caminhonete ${numero(n)} ${n === 1 ? 'vez' : 'vezes'}`,
  fabrica: (n) => `pôs as fábricas para trabalhar ${numero(n)} ${n === 1 ? 'vez' : 'vezes'}`,
};

/** "Zé colheu 34": o que cada um fez enquanto o jogo esteve fechado. Vazio se não há o que contar. */
export function resumoDaVolta(antes: Estado, depois: Estado, eventos: readonly Evento[], agora: TempoDeJogo): string[] {
  if (depois.relogio.ultimaHora - antes.relogio.ultimaHora < SUMIDO_MS) return [];
  const faltou = eventos.find((e) => e.tipo === 'faltouSalario');
  const parou =
    faltou?.tipo === 'faltouSalario' && depois.gente?.ajudantes.some((a) => parado(a, depois))
      ? [`Os ajudantes pararam por falta de moedas há ${duracao(Math.max(1000, agora - faltou.desde))}`]
      : [];
  const fez = (depois.gente?.ajudantes ?? []).flatMap((a, i) => {
    const n = a.feito - (antes.gente?.ajudantes[i]?.feito ?? a.feito);
    return n > 0 && a.funcao ? [`${nomeDoAjudante(depois, i)} ${FEZ[a.funcao](n)}`] : [];
  });
  return [...parou, ...fez];
}

export function criarResumo(camada: HTMLElement) {
  const lista = el('ul', {});
  const cartao = el(
    'div',
    { class: 'tutorial resumo papel', id: 'resumo', role: 'status' },
    el('p', {}, 'Enquanto você esteve fora:'),
    lista,
    el('div', {}, el('button', { type: 'button', class: 'forte', id: 'resumo-ok', aoClicar: () => (cartao.hidden = true) }, 'Que bom')),
  );
  cartao.hidden = true;
  camada.querySelector('.avisos')!.prepend(cartao);
  return {
    get aberto() {
      return !cartao.hidden;
    },
    /** Abrindo um menu, o aviso sai da frente: os dois não dividem a tela. */
    fechar(): void {
      cartao.hidden = true;
    },
    mostrar(linhas: readonly string[]): void {
      if (!linhas.length) return;
      const mais = linhas.length - 5;
      lista.replaceChildren(...linhas.slice(0, 5).map((t) => el('li', {}, t)), ...(mais > 0 ? [el('li', {}, `e mais ${numero(mais)}`)] : []));
      cartao.hidden = false;
    },
  };
}
