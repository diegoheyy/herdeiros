import { tempoDeJogo, type CoisaDaSede, type CriarTela, type Evento, type IdFerramenta, type Ponto } from '../contratos';
import { jaAdiantada } from './apresentar';
import { el } from './elementos';
import { icone } from './icones';
import { guardar, lembrar } from './memoria';
import { TOTAL_DE_PASSOS, andar, passo, type Passo } from './passos';
import { duracao } from './textos';

/**
 * O MINI TUTORIAL: um cartão com uma frase e "Pular", o botão do passo aceso entre os outros apagados e, se o
 * jogador para por uns segundos, a mãozinha mostrando o gesto inteiro, com o rastro do caminho. Numa fazenda nova ele começa sozinho; pelo menu dá para rever, e aí cada passo é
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
const CICLO_MS = 1900;
/** Parado por este tempo, a mãozinha aparece; num passo novo, mais cedo. */
const PARADO_MS = 3000;
const PASSO_NOVO_MS = 1200;
const SVG = 'http://www.w3.org/2000/svg';

export function criarTutorial(o: OpcoesDoTutorial) {
  const texto = el('p', {});
  const conta = el('small', {});
  const proximo = el('button', { type: 'button', class: 'forte', id: 'proximo', aoClicar: () => irPara(n + 1) }, 'Próximo');
  /** A coisa do passo está fora da tela: quem leva o mapa até lá é o jogador, com este botão. */
  const mostrarLugar = el('button', { type: 'button', class: 'forte', id: 'ir-ate-la', aoClicar: () => { if (longe) o.mundo.irAteCoisa(longe); } }, 'Ir até lá');
  mostrarLugar.hidden = true;
  let longe: CoisaDaSede | null = null;
  const pular = el('button', { type: 'button', class: 'pular', id: 'pular', aoClicar: () => acabar() }, 'Pular');
  const cartao = el('div', { class: 'tutorial papel', id: 'tutorial', role: 'status' }, conta, texto, el('div', {}, pular, mostrarLugar, proximo));
  const mao = el('div', { class: 'maozinha', id: 'maozinha', 'aria-hidden': 'true' }, icone('livre'));
  const rastro = document.createElementNS(SVG, 'svg');
  rastro.setAttribute('class', 'rastro');
  rastro.setAttribute('aria-hidden', 'true');
  const desenhar = (classe: string) => {
    const linha = document.createElementNS(SVG, 'path');
    linha.setAttribute('class', classe);
    rastro.append(linha);
    return linha;
  };
  const [caminho, borda, miolo] = [desenhar('caminho'), desenhar('borda'), desenhar('miolo')];
  cartao.hidden = mao.hidden = true;
  rastro.style.display = 'none';
  o.camada.append(rastro, mao);

  /** Desde quando o jogador não faz nada, e se o dedo está na tela. */
  let parouEm = 0;
  let apertando = false;
  const mexeu = (e: Event) => {
    if (e.type === 'pointerdown') apertando = true;
    else if (e.type !== 'keydown' && e.type !== 'wheel') apertando = false;
    parouEm = performance.now();
  };
  const AVISOS = ['pointerdown', 'pointerup', 'pointercancel', 'keydown', 'wheel'];
  for (const tipo of AVISOS) window.addEventListener(tipo, mexeu, { capture: true, passive: true });

  let n = TOTAL_DE_PASSOS;
  let revendo = false;
  let quadro = 0;
  let mostrado = '';
  let doPasso: HTMLElement | null = null;

  const agora = () => tempoDeJogo(o.jogo.estado.relogio, o.hora());
  const ativo = () => n < TOTAL_DE_PASSOS;

  function irPara(novo: number): void {
    if (novo !== n) parouEm = performance.now() - (PARADO_MS - PASSO_NOVO_MS);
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
    rastro.style.display = 'none';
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
    const escrito = gesto.tipo === 'esperar' ? `${atual.texto}: ${duracao(Math.max(1000, gesto.ate - agora()))}` : atual.texto;
    // Com a confirmação aberta não falta ir a lugar nenhum.
    longe = gesto.tipo === 'tocar' && !o.camada.querySelector('#arrumar-galinheiro') && !aVista(o.mundo.sedeNaTela(gesto.coisa)) ? gesto.coisa : null;
    if (mostrarLugar.hidden !== !longe) mostrarLugar.hidden = !longe;
    const chave = `${n} ${escrito}`;
    if (chave !== mostrado) {
      mostrado = chave;
      texto.textContent = escrito;
      conta.textContent = `${n + 1} de ${TOTAL_DE_PASSOS}`;
      proximo.hidden = !revendo;
    }
    return atual;
  }

  /** Dá para tocar ali: dentro da tela, e não debaixo das barras de cima e de baixo. */
  const aVista = ({ x, y }: Ponto) => x > 24 && x < o.raiz.clientWidth - 24 && y > 70 && y < o.raiz.clientHeight - 90;

  const meioDe = (alvo: HTMLElement) => {
    const [a, b] = [alvo.getBoundingClientRect(), o.raiz.getBoundingClientRect()];
    return { x: a.x + a.width / 2 - b.x, y: a.y + a.height / 2 - b.y };
  };

  /** A ponta do dedo na beira de baixo: o nome do botão continua à vista. */
  const embaixoDe = (alvo: HTMLElement) => ({ ...meioDe(alvo), y: meioDe(alvo).y + alvo.offsetHeight / 2 - 4 });

  /** O ponto a `ida` (0 a 1) do caminho, e o trecho já feito. */
  function noCaminho(pontos: readonly Ponto[], ida: number): { em: Ponto; feito: Ponto[] } {
    const trechos = pontos.slice(1).map((ate, i) => Math.hypot(ate.x - pontos[i]!.x, ate.y - pontos[i]!.y));
    let falta = ida * trechos.reduce((s, t) => s + t, 0);
    const feito = [pontos[0]!];
    for (const [i, tamanho] of trechos.entries()) {
      const [de, ate] = [pontos[i]!, pontos[i + 1]!];
      if (falta < tamanho) {
        const em = { x: de.x + ((ate.x - de.x) * falta) / tamanho, y: de.y + ((ate.y - de.y) * falta) / tamanho };
        return { em, feito: [...feito, em] };
      }
      falta -= tamanho;
      feito.push(ate);
    }
    return { em: feito.at(-1)!, feito };
  }
  const tracado = (pontos: readonly Ponto[]) => pontos.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

  /** A mãozinha, a cada quadro: o mapa pode estar andando debaixo dela. */
  function animar(ms: number): void {
    quadro = requestAnimationFrame(animar);
    const { gesto } = mostrar();
    if (apertando || performance.now() - parouEm < PARADO_MS) {
      mao.hidden = true;
      rastro.style.display = 'none';
      return;
    }
    let rota: Ponto[] | null = null;
    let feito: Ponto[] = [];
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const k = parado ? 0 : (ms % CICLO_MS) / CICLO_MS;
    let em: { x: number; y: number } | null = null;
    /** 1 é apertando. */
    let aperto = parado ? 0 : Math.max(0, Math.sin(k * Math.PI * 2));
    // Com a confirmação aberta, o que falta é o botão dela.
    const confirmar = o.camada.querySelector<HTMLElement>('#arrumar-galinheiro');
    if (gesto.tipo === 'tocar') em = confirmar ? meioDe(confirmar) : longe ? embaixoDe(mostrarLugar) : o.mundo.sedeNaTela(gesto.coisa);
    else if (gesto.tipo === 'vender') em = meioDe(o.vender);
    else if (gesto.tipo === 'arrastar') {
      if (o.ferramenta() !== gesto.ferramenta) em = meioDe(o.botoes[gesto.ferramenta]);
      else {
        rota = gesto.quadrados.map((q) => o.mundo.pontoNaTela(q));
        const ida = parado ? 1 : Math.min(1, Math.max(0, (k - 0.15) / 0.65));
        ({ em, feito } = noCaminho(rota, ida));
        aperto = k > 0.1 && k < 0.85 ? 1 : 0;
      }
    }
    mao.hidden = !em;
    // A ponta do dedo fica no ponto.
    if (em) mao.style.transform = `translate(${em.x - 21}px, ${em.y - 6}px) scale(${1 - 0.14 * aperto})`;
    rastro.style.display = rota && rota.length > 1 ? '' : 'none';
    if (rota && rota.length > 1) {
      caminho.setAttribute('d', tracado(rota));
      borda.setAttribute('d', tracado(feito));
      miolo.setAttribute('d', tracado(feito));
    }
  }

  function comecar(de: number, soMostrar: boolean): void {
    revendo = soMostrar;
    n = -1;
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
      // Fazenda trazida para um aparelho que já tinha começado o tutorial: ele não volta por cima dela.
      if (jaAdiantada(estado)) return guardar('tutorial', 'feito');
      const nova = !estado.quartos[1] && !estado.quartos[2] && estado.casa === 1 && !estado.galinheiro.arrumado && Object.keys(estado.lotes).length === 1 && estado.lotes['0,0']!.quadrados.every((q) => q.chao === 'mato');
      if (guardado !== null) comecar(Number(guardado) || 0, false);
      else if (nova) comecar(0, false);
    },
    rever: () => comecar(0, true),
    /** A fazenda mudou: anda o que já foi feito. */
    conferir(eventos: readonly Evento[] = []) {
      if (!ativo()) return;
      // Quem vendeu, mesmo fora de hora, já passou pela venda.
      const vendeu = eventos.some((e) => e.tipo === 'caminhoneteSaiu');
      const novo = revendo ? n : andar(o.regras, o.jogo.estado, agora(), vendeu ? Math.max(n, 6) : n);
      if (novo !== n) irPara(novo);
      else mostrar();
    },
    destruir() {
      cancelAnimationFrame(quadro);
      for (const tipo of AVISOS) window.removeEventListener(tipo, mexeu, true);
      mao.remove();
      rastro.remove();
    },
  };
}
