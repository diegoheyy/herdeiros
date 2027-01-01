/**
 * RECEITAS DOS SONS
 *
 * Todo som do jogo é feito aqui, por código: nenhuma gravação. Cada receita monta os seus pedaços no
 * contexto que receber, a partir da hora `t` (em segundos do contexto), e se desfaz sozinha.
 * Servem também num `OfflineAudioContext`, que é como o teste mede volume e duração.
 *
 * `passo` muda o tom: é o que faz a colheita subir a cada pé.
 */
export type Receita = (ctx: BaseAudioContext, saida: AudioNode, t: number, passo?: number) => void;

/** Escala de cinco notas: qualquer sequência soa bem, mesmo com o dedo parando no meio. */
const ESCALA = [0, 2, 4, 7, 9];

export function notaDaEscala(passo: number): number {
  const p = Math.max(0, Math.floor(passo));
  return 12 * Math.floor(p / ESCALA.length) + ESCALA[p % ESCALA.length]!;
}

const hertz = (base: number, semitons: number) => base * 2 ** (semitons / 12);

const chiados = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Dois segundos de chiado branco, feitos uma vez por contexto. */
function chiado(ctx: BaseAudioContext): AudioBuffer {
  let buffer = chiados.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
    chiados.set(ctx, buffer);
  }
  return buffer;
}

interface Volta {
  /** Volume no ponto mais alto. */
  readonly pico: number;
  readonly subida: number;
  readonly descida: number;
}

function volume(ctx: BaseAudioContext, saida: AudioNode, t: number, { pico, subida, descida }: Volta): GainNode {
  const ganho = ctx.createGain();
  ganho.gain.setValueAtTime(0.0001, t);
  ganho.gain.linearRampToValueAtTime(pico, t + subida);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t + subida + descida);
  ganho.connect(saida);
  return ganho;
}

interface Tom extends Volta {
  readonly forma: OscillatorType;
  readonly de: number;
  readonly ate?: number;
}

function tom(ctx: BaseAudioContext, saida: AudioNode, t: number, o: Tom): void {
  const fonte = ctx.createOscillator();
  fonte.type = o.forma;
  fonte.frequency.setValueAtTime(o.de, t);
  if (o.ate) fonte.frequency.exponentialRampToValueAtTime(o.ate, t + o.subida + o.descida * 0.6);
  fonte.connect(volume(ctx, saida, t, o));
  fonte.start(t);
  fonte.stop(t + o.subida + o.descida + 0.02);
}

interface Sopro extends Volta {
  readonly filtro: BiquadFilterType;
  readonly de: number;
  readonly ate?: number;
  readonly q?: number;
}

function sopro(ctx: BaseAudioContext, saida: AudioNode, t: number, o: Sopro): void {
  const fonte = ctx.createBufferSource();
  fonte.buffer = chiado(ctx);
  const filtro = ctx.createBiquadFilter();
  filtro.type = o.filtro;
  filtro.Q.value = o.q ?? 0.8;
  filtro.frequency.setValueAtTime(o.de, t);
  if (o.ate) filtro.frequency.exponentialRampToValueAtTime(o.ate, t + o.subida + o.descida * 0.7);
  fonte.connect(filtro).connect(volume(ctx, saida, t, o));
  // Começar cada vez num ponto diferente do chiado evita o som de metralhadora no arrasto.
  fonte.start(t, Math.random() * 1.2);
  fonte.stop(t + o.subida + o.descida + 0.02);
}

const pouco = (faixa: number) => 1 + (Math.random() - 0.5) * faixa;

/** Foice: o ar que a lâmina corta, o talo que estala e o capim que cai. */
const foice: Receita = (ctx, saida, t) => {
  const v = pouco(0.3);
  sopro(ctx, saida, t, { filtro: 'bandpass', de: 1500 * v, ate: 5200 * v, q: 1.5, pico: 0.42, subida: 0.03, descida: 0.07 });
  for (let i = 0; i < 3; i++) {
    sopro(ctx, saida, t + 0.04 + i * 0.021 * pouco(0.6), { filtro: 'highpass', de: 3400 * pouco(0.4), pico: 0.34, subida: 0.001, descida: 0.026 });
  }
  sopro(ctx, saida, t + 0.11, { filtro: 'bandpass', de: 1500 * v, ate: 650, q: 0.9, pico: 0.2, subida: 0.03, descida: 0.13 });
};

/** Um pipoco do motor velho. */
function pipoco(ctx: BaseAudioContext, saida: AudioNode, t: number, forca: number, altura: number): void {
  tom(ctx, saida, t, { forma: 'triangle', de: altura * pouco(0.08), ate: 46, pico: 0.42 * forca, subida: 0.004, descida: 0.075 });
  sopro(ctx, saida, t, { filtro: 'lowpass', de: 420, pico: 0.16 * forca, subida: 0.004, descida: 0.06 });
}

/** A caminhonete velha: a partida engasga, o motor pega, ela arranca e some na distância. */
const motor: Receita = (ctx, saida, t) => {
  // A partida: três voltas do arranque.
  for (let i = 0; i < 3; i++) {
    tom(ctx, saida, t + i * 0.16, { forma: 'sawtooth', de: 150, ate: 210, pico: 0.14, subida: 0.02, descida: 0.09 });
    sopro(ctx, saida, t + i * 0.16, { filtro: 'bandpass', de: 900, q: 2, pico: 0.12, subida: 0.02, descida: 0.09 });
  }
  // Pegou: os pipocos se juntam (acelera) e depois vão ficando fracos e abafados.
  let quando = t + 0.52;
  for (let i = 0; i < 34; i++) {
    const longe = Math.max(0, (i - 10) / 24);
    pipoco(ctx, saida, quando, (1 - longe) ** 1.6, 70 + Math.min(i, 12) * 5 - longe * 40);
    quando += Math.max(0.062, 0.13 - i * 0.006);
  }
};

/** A volta: a derrapada do cavalo de pau, o motor morrendo e o último engasgo. */
const chegada: Receita = (ctx, saida, t) => {
  sopro(ctx, saida, t, { filtro: 'bandpass', de: 1500, ate: 750, q: 7, pico: 0.9, subida: 0.12, descida: 0.85 });
  sopro(ctx, saida, t + 0.05, { filtro: 'bandpass', de: 2300, ate: 1300, q: 9, pico: 0.5, subida: 0.1, descida: 0.7 });
  sopro(ctx, saida, t + 0.15, { filtro: 'lowpass', de: 900, ate: 250, pico: 0.3, subida: 0.2, descida: 0.9 });
  let quando = t + 1.1;
  for (let i = 0; i < 9; i++) {
    pipoco(ctx, saida, quando, 0.8 - i * 0.05, 70 - i * 3);
    quando += 0.09 + i * 0.016; // cada vez mais devagar, até desligar
  }
  sopro(ctx, saida, quando + 0.1, { filtro: 'lowpass', de: 600, ate: 120, pico: 0.22, subida: 0.02, descida: 0.3 });
};

/** Serrote: vai e vem na madeira. */
const serra: Receita = (ctx, saida, t) => {
  for (let i = 0; i < 4; i++) {
    const vai = i % 2 === 0;
    sopro(ctx, saida, t + i * 0.2, { filtro: 'bandpass', de: vai ? 1800 : 3000, ate: vai ? 3200 : 1700, q: 3, pico: 0.5, subida: 0.06, descida: 0.13 });
    tom(ctx, saida, t + i * 0.2, { forma: 'sawtooth', de: vai ? 96 : 118, pico: 0.07, subida: 0.05, descida: 0.13 });
  }
};

/** Terra: a pancada grave e o farelo que cai. */
const enxada: Receita = (ctx, saida, t) => {
  const v = pouco(0.2);
  tom(ctx, saida, t, { forma: 'sine', de: 165 * v, ate: 62, pico: 0.6, subida: 0.004, descida: 0.15 });
  sopro(ctx, saida, t, { filtro: 'lowpass', de: 1700 * v, ate: 500, pico: 0.42, subida: 0.004, descida: 0.1 });
  sopro(ctx, saida, t + 0.07, { filtro: 'bandpass', de: 2100, q: 1.6, pico: 0.12, subida: 0.02, descida: 0.09 });
};

/** Três sementes caindo na terra. */
const semente: Receita = (ctx, saida, t) => {
  for (let i = 0; i < 3; i++) {
    tom(ctx, saida, t + i * 0.042 * pouco(0.5), { forma: 'triangle', de: (760 + i * 130) * pouco(0.15), ate: 420, pico: 0.3, subida: 0.002, descida: 0.05 });
  }
  sopro(ctx, saida, t + 0.1, { filtro: 'lowpass', de: 900, pico: 0.16, subida: 0.01, descida: 0.07 });
};

/** Chuvisco do regador, com umas gotas. */
const agua: Receita = (ctx, saida, t) => {
  sopro(ctx, saida, t, { filtro: 'bandpass', de: 2600, ate: 1700, q: 0.7, pico: 0.24, subida: 0.05, descida: 0.26 });
  for (let i = 0; i < 4; i++) {
    const de = 520 * pouco(0.5);
    tom(ctx, saida, t + 0.03 + i * 0.06 * pouco(0.6), { forma: 'sine', de, ate: de * 1.9, pico: 0.17, subida: 0.004, descida: 0.055 });
  }
};

/** O "pop" de arrancar o pé. Sobe na escala a cada um da sequência, por duas oitavas. */
const colher: Receita = (ctx, saida, t, passo = 0) => {
  const f = hertz(330, notaDaEscala(Math.min(passo, 10)));
  sopro(ctx, saida, t, { filtro: 'highpass', de: 2400, pico: 0.12, subida: 0.002, descida: 0.035 });
  tom(ctx, saida, t, { forma: 'triangle', de: f * 0.72, ate: f, pico: 0.42, subida: 0.006, descida: 0.17 });
  tom(ctx, saida, t + 0.01, { forma: 'sine', de: f * 2, pico: 0.13, subida: 0.004, descida: 0.11 });
};

/** Moedas caindo na mão. `passo` é quantas: de 1 a 6. */
const moeda: Receita = (ctx, saida, t, passo = 2) => {
  const quantas = Math.max(1, Math.min(6, Math.round(passo)));
  for (let i = 0; i < quantas; i++) {
    const inicio = t + i * 0.075;
    const f = hertz(988, notaDaEscala(i));
    tom(ctx, saida, inicio, { forma: 'triangle', de: f, pico: 0.26, subida: 0.003, descida: 0.12 });
    tom(ctx, saida, inicio + 0.05, { forma: 'triangle', de: f * 1.335, pico: 0.24, subida: 0.003, descida: 0.24 });
  }
};

/** Compra: carimbo na madeira e um acorde de viola subindo. */
const compra: Receita = (ctx, saida, t) => {
  tom(ctx, saida, t, { forma: 'sine', de: 210, ate: 95, pico: 0.55, subida: 0.003, descida: 0.12 });
  [0, 4, 7, 12, 16].forEach((semitons, i) => {
    const f = hertz(261.6, semitons);
    const inicio = t + 0.07 + i * 0.062;
    tom(ctx, saida, inicio, { forma: 'triangle', de: f, pico: 0.26, subida: 0.005, descida: 0.6 });
    tom(ctx, saida, inicio, { forma: 'sine', de: f * 2, pico: 0.09, subida: 0.004, descida: 0.32 });
  });
};

/** Batidinha oca, para "não deu". Curta e baixa: avisa sem ralhar. */
const recusa: Receita = (ctx, saida, t) => {
  tom(ctx, saida, t, { forma: 'triangle', de: 233, ate: 205, pico: 0.3, subida: 0.004, descida: 0.09 });
  tom(ctx, saida, t + 0.11, { forma: 'triangle', de: 185, ate: 160, pico: 0.3, subida: 0.004, descida: 0.13 });
};

/** Presente da vizinha. */
const presente: Receita = (ctx, saida, t) => {
  [0, 4, 7].forEach((passo, i) =>
    tom(ctx, saida, t + i * 0.11, { forma: 'triangle', de: hertz(523.3, passo), pico: 0.26, subida: 0.006, descida: 0.26 }),
  );
};

/** Obra: quatro marteladas na madeira. */
const martelo: Receita = (ctx, saida, t) => {
  for (let i = 0; i < 4; i++) {
    const inicio = t + i * 0.26;
    tom(ctx, saida, inicio, { forma: 'sine', de: 240 * pouco(0.15), ate: 90, pico: 0.5, subida: 0.002, descida: 0.09 });
    sopro(ctx, saida, inicio, { filtro: 'bandpass', de: 1800 * pouco(0.2), q: 2, pico: 0.3, subida: 0.001, descida: 0.035 });
  }
};

/** Voltar atrás: a foice ao contrário e duas notas que descem. Manso, porque não é erro nem castigo. */
const desfazer: Receita = (ctx, saida, t) => {
  sopro(ctx, saida, t, { filtro: 'bandpass', de: 2300, ate: 800, q: 1.1, pico: 0.3, subida: 0.05, descida: 0.12 });
  [7, 0].forEach((semitons, i) => tom(ctx, saida, t + 0.03 + i * 0.085, { forma: 'triangle', de: hertz(330, semitons), pico: 0.22, subida: 0.006, descida: 0.13 }));
};

/** Toque de botão: um estalo de madeira. */
const botao: Receita = (ctx, saida, t) => {
  tom(ctx, saida, t, { forma: 'triangle', de: 520, ate: 330, pico: 0.2, subida: 0.002, descida: 0.045 });
};

/** Um passarinho longe: de dois a quatro pios. Faz parte do fundo. */
export const passarinho: Receita = (ctx, saida, t) => {
  const base = 2300 + Math.random() * 1300;
  const pios = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < pios; i++) {
    const de = base * pouco(0.12);
    tom(ctx, saida, t + i * (0.13 + Math.random() * 0.05), { forma: 'sine', de, ate: de * (Math.random() < 0.5 ? 1.32 : 0.78), pico: 0.12, subida: 0.02, descida: 0.09 });
  }
};

/** Vento leve nas folhas, sem fim. Devolve a função que para. */
export function vento(ctx: BaseAudioContext, saida: AudioNode, t: number): () => void {
  const fonte = ctx.createBufferSource();
  fonte.buffer = chiado(ctx);
  fonte.loop = true;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = 480;
  const ganho = ctx.createGain();
  ganho.gain.value = 0.16;
  // O vento vai e vem devagar, em 11 segundos.
  const onda = ctx.createOscillator();
  onda.frequency.value = 0.09;
  const fundura = ctx.createGain();
  fundura.gain.value = 0.08;
  onda.connect(fundura).connect(ganho.gain);
  fonte.connect(filtro).connect(ganho).connect(saida);
  fonte.start(t);
  onda.start(t);
  return () => {
    fonte.stop();
    onda.stop();
    ganho.disconnect();
  };
}

/** Obra de água no lugar: duas bombadas e a água que sobe. */
const bomba: Receita = (ctx, saida, t) => {
  for (let i = 0; i < 2; i++) {
    const inicio = t + i * 0.19;
    tom(ctx, saida, inicio, { forma: 'sine', de: 150, ate: 95, pico: 0.4, subida: 0.01, descida: 0.11 });
    sopro(ctx, saida, inicio, { filtro: 'bandpass', de: 500, ate: 1500, q: 2.5, pico: 0.3, subida: 0.06, descida: 0.1 });
  }
  for (let i = 0; i < 5; i++) {
    const de = 430 * pouco(0.4) + i * 70;
    tom(ctx, saida, t + 0.36 + i * 0.055, { forma: 'sine', de, ate: de * 1.8, pico: 0.15, subida: 0.004, descida: 0.06 });
  }
};

/** Obra de energia no lugar: um estalo e o vento que passa. */
const estalo: Receita = (ctx, saida, t) => {
  sopro(ctx, saida, t, { filtro: 'highpass', de: 3800, pico: 0.4, subida: 0.001, descida: 0.03 });
  tom(ctx, saida, t, { forma: 'square', de: 1300, ate: 380, pico: 0.12, subida: 0.002, descida: 0.05 });
  sopro(ctx, saida, t + 0.06, { filtro: 'bandpass', de: 350, ate: 1300, q: 3, pico: 0.28, subida: 0.25, descida: 0.4 });
  tom(ctx, saida, t + 0.1, { forma: 'triangle', de: 220, ate: 440, pico: 0.14, subida: 0.2, descida: 0.25 });
};

/** Festa baixinha, ao receber uma meta: umas notas que sobem e o chiado de um confete. */
const festa: Receita = (ctx, saida, t) => {
  [0, 4, 7, 12, 7, 12].forEach((semitons, i) => tom(ctx, saida, t + i * 0.09, { forma: 'triangle', de: hertz(523.3, semitons), pico: 0.16, subida: 0.006, descida: 0.22 }));
  sopro(ctx, saida, t + 0.5, { filtro: 'highpass', de: 5000, pico: 0.1, subida: 0.03, descida: 0.3 });
};

export const RECEITAS = { foice, enxada, semente, agua, colher, moeda, compra, martelo, recusa, presente, botao, desfazer, motor, chegada, serra, bomba, estalo, festa } as const;
export type NomeDoSom = keyof typeof RECEITAS;

/** Junta tudo e segura os picos, para trinta sons num arrasto não estourarem. */
export function mesa(ctx: BaseAudioContext, destino: AudioNode): { readonly efeitos: GainNode; readonly fundo: GainNode } {
  const limite = ctx.createDynamicsCompressor();
  limite.threshold.value = -14;
  limite.knee.value = 10;
  limite.ratio.value = 8;
  limite.attack.value = 0.003;
  limite.release.value = 0.15;
  const geral = ctx.createGain();
  geral.gain.value = 0.7;
  limite.connect(geral).connect(destino);
  const efeitos = ctx.createGain();
  efeitos.gain.value = 0.8;
  const fundo = ctx.createGain();
  fundo.gain.value = 0.3;
  efeitos.connect(limite);
  fundo.connect(limite);
  return { efeitos, fundo };
}
