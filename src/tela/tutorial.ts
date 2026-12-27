import { tempoDeJogo, type CriarTela, type IdFerramenta } from '../contratos';
import { el } from './elementos';
import { icone } from './icones';
import { guardar, lembrar } from './memoria';
import { TOTAL_DE_PASSOS, andar, passo, type Passo } from './passos';

/**
 * O MINI TUTORIAL: um cartão com uma frase e "Pular", a mãozinha mostrando o gesto no lugar certo e, embaixo,
 * só o botão daquele passo. Numa fazenda nova ele começa sozinho; pelo menu dá para rever, e aí cada passo é
 * só mostrado, com "Próximo".
 */
type Opcoes = Parameters<CriarTela>[0];

export interface OpcoesDoTutorial extends Pick<Opcoes, 'raiz' | 'jogo' | 'regras' | 'mundo' | 'hora'> {
  readonly botoes: Record<IdFerramenta, HTMLElement>;
  readonly vender: HTMLElement;
  /** Onde a camada da tela mora: é nela que se escondem os outros botões. */
  readonly camada: HTMLElement;
  ferramenta(): IdFerramenta;
  aoAcabar(): void;
}

/** Uma ida da mãozinha, do começo ao fim do gesto. */
const CICLO_MS = 1600;

export function criarTutorial(o: OpcoesDoTutorial) {
  const texto = el('p', {});
  const conta = el('small', {});
  const proximo = el('button', { type: 'button', class: 'forte', id: 'proximo', aoClicar: () => irPara(n + 1) }, 'Próximo');
  const pular = el('button', { type: 'button', class: 'pular', id: 'pular', aoClicar: () => acabar() }, 'Pular');
  const cartao = el('div', { class: 'tutorial papel', id: 'tutorial', role: 'status' }, conta, texto, el('div', {}, pular, proximo));
  const mao = el('div', { class: 'maozinha', id: 'maozinha', 'aria-hidden': 'true' }, icone('livre'));
  cartao.hidden = mao.hidden = true;
  o.camada.append(mao);

  let n = TOTAL_DE_PASSOS;
  let revendo = false;
  let quadro = 0;
  let mostrado = '';
  let doPasso: HTMLElement | null = null;

  const agora = () => tempoDeJogo(o.jogo.estado.relogio, o.hora());
  const ativo = () => n < TOTAL_DE_PASSOS;

  function irPara(novo: number): void {
    n = novo;
    if (n >= TOTAL_DE_PASSOS) return acabar();
    if (!revendo) guardar('tutorial', String(n));
    mostrar();
  }

  function acabar(): void {
    if (!cartao.hidden) o.aoAcabar();
    n = TOTAL_DE_PASSOS;
    guardar('tutorial', 'feito');
    cancelAnimationFrame(quadro);
    cartao.hidden = mao.hidden = true;
    delete o.camada.dataset['tutorial'];
    marcar(null);
    mostrado = '';
  }

  function marcar(botao: HTMLElement | null): void {
    if (botao === doPasso) return;
    doPasso?.classList.remove('do-passo');
    botao?.classList.add('do-passo');
    doPasso = botao;
  }

  /** O cartão e o botão à mostra. Chamado a cada mudança e a cada quadro; só mexe quando muda. */
  function mostrar(): Passo {
    const atual = passo(o.regras, o.jogo.estado, agora(), n);
    const { gesto } = atual;
    marcar(gesto.tipo === 'arrastar' ? o.botoes[gesto.ferramenta] : gesto.tipo === 'vender' ? o.vender : null);
    const chave = `${n} ${atual.texto}`;
    if (chave !== mostrado) {
      mostrado = chave;
      texto.textContent = atual.texto;
      conta.textContent = `${n + 1} de ${TOTAL_DE_PASSOS}`;
      proximo.hidden = !revendo;
    }
    return atual;
  }

  const meioDe = (alvo: HTMLElement) => {
    const [a, b] = [alvo.getBoundingClientRect(), o.raiz.getBoundingClientRect()];
    return { x: a.x + a.width / 2 - b.x, y: a.y + a.height / 2 - b.y };
  };

  /** A mãozinha, a cada quadro: o mapa pode estar andando debaixo dela. */
  function animar(ms: number): void {
    quadro = requestAnimationFrame(animar);
    const { gesto } = mostrar();
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const k = parado ? 0 : (ms % CICLO_MS) / CICLO_MS;
    let em: { x: number; y: number } | null = null;
    /** 1 é apertando. */
    let aperto = parado ? 0 : Math.max(0, Math.sin(k * Math.PI * 2));
    if (gesto.tipo === 'tocar') em = o.mundo.sedeNaTela(gesto.coisa);
    else if (gesto.tipo === 'vender') em = meioDe(o.vender);
    else if (gesto.tipo === 'arrastar') {
      if (o.ferramenta() !== gesto.ferramenta) em = meioDe(o.botoes[gesto.ferramenta]);
      else {
        const [de, ate] = [o.mundo.pontoNaTela(gesto.quadrados[0]!), o.mundo.pontoNaTela(gesto.quadrados.at(-1)!)];
        const ida = Math.min(1, Math.max(0, (k - 0.15) / 0.65));
        em = { x: de.x + (ate.x - de.x) * ida, y: de.y + (ate.y - de.y) * ida };
        aperto = k > 0.1 && k < 0.85 ? 1 : 0;
      }
    }
    mao.hidden = !em;
    // A ponta do dedo fica no ponto.
    if (em) mao.style.transform = `translate(${em.x - 16}px, ${em.y - 4}px) scale(${1 - 0.14 * aperto})`;
  }

  function comecar(de: number, soMostrar: boolean): void {
    revendo = soMostrar;
    mostrado = '';
    o.camada.dataset['tutorial'] = '';
    cartao.hidden = false;
    irPara(de);
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(animar);
  }

  return {
    cartao,
    get ativo() {
      return ativo();
    },
    /** Na abertura: segue de onde parou, ou começa numa fazenda em que ninguém mexeu. */
    abrir() {
      const guardado = lembrar('tutorial');
      if (guardado === 'feito') return;
      const { estado } = o.jogo;
      const nova = !estado.quartos[1] && !estado.quartos[2] && estado.casa === 1 && !estado.galinheiro.arrumado && Object.keys(estado.lotes).length === 1 && estado.lotes['0,0']!.quadrados.every((q) => q.chao === 'mato');
      if (guardado !== null) comecar(Number(guardado) || 0, false);
      else if (nova) comecar(0, false);
    },
    rever: () => comecar(0, true),
    /** A fazenda mudou: anda o que já foi feito. */
    conferir() {
      if (!ativo()) return;
      const novo = revendo ? n : andar(o.regras, o.jogo.estado, agora(), n);
      if (novo !== n) irPara(novo);
      else mostrar();
    },
    destruir() {
      cancelAnimationFrame(quadro);
      mao.remove();
    },
  };
}
