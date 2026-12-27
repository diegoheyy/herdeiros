/**
 * PERFIS DO ROBÔ
 *
 * O robô joga com tempo de gente. Aqui está quanto cada tipo de pessoa demora em cada coisa, em
 * segundos. São estimativas para um celular em pé, com um dedo; ainda não foram medidas com alguém
 * jogando de verdade. Se um dia forem, é só trocar os números.
 *
 * Estes números NÃO são de equilíbrio: para o robô bater um alvo, mexa em `src/dados/`, não aqui.
 */
export interface Perfil {
  readonly nome: string;
  /** Quadrados que o dedo atravessa por segundo ao arrastar. */
  readonly quadradosPorSegundo: number;
  /** Trocar de ferramenta no botão. */
  readonly trocarFerramenta: number;
  /** Levar o dedo até o lugar certo e encostar, a cada gesto. */
  readonly mirar: number;
  /** Pensar no que fazer a seguir. */
  readonly decidir: number;
  /** Mover o mapa, com dois dedos, quando o trabalho sai da tela. */
  readonly moverMapa: number;
  /** Quadrados que o dedo percorre antes de precisar mover o mapa. */
  readonly caminhoNaTela: number;
  /** Achar o botão ou a caminhonete, vender e voltar. */
  readonly vender: number;
  /** Abrir a compra, ler e confirmar. */
  readonly comprar: number;
  /** Olhar a tela antes do primeiro gesto do jogo. */
  readonly abrirOJogo: number;
  /** Parte dos quadrados que o dedo pula sem querer e fica para depois. */
  readonly errar: number;
  /** A cada tantos segundos, larga o jogo por outros tantos (mensagem, conversa). */
  readonly pausaACada: number;
  readonly pausaDura: number;
  /** Quantos quadrados limpa ou prepara antes de olhar o resto. */
  readonly porVez: number;
  /** Se rega quando a terra toda já está em uso. Quem não rega, não rega nunca. */
  readonly rega: boolean;
  /** `calcula`: planta o que rende mais agora. `maisCara`: a mais cara que enche um canteiro com metade das moedas. */
  readonly escolhe: 'calcula' | 'maisCara';
  /** Compra melhoria quando ela custa até esta parte do preço do próximo lote. */
  readonly gostaDeMelhoria: number;
  /**
   * Só compra melhoria que se paga em até tantos minutos, ou antes de dar para comprar o próximo lote.
   * `null`: não faz essa conta.
   */
  readonly seEmMinutos: number | null;
  /** Depois de tantas melhorias por lote que tem, para e junta dinheiro para o próximo lote. */
  readonly melhoriasPorLote: number;
  /** Ao comprar, guarda para semente até esta parte do preço do próximo lote. */
  readonly guarda: number;
}

export const DISTRAIDO: Perfil = {
  nome: 'distraído',
  quadradosPorSegundo: 3,
  trocarFerramenta: 1.2,
  mirar: 0.7,
  decidir: 1.5,
  moverMapa: 1.5,
  caminhoNaTela: 18,
  vender: 3,
  comprar: 5,
  abrirOJogo: 4,
  errar: 0.1,
  pausaACada: 45,
  pausaDura: 6,
  porVez: 10,
  rega: false,
  escolhe: 'maisCara',
  gostaDeMelhoria: 0.6,
  seEmMinutos: null,
  melhoriasPorLote: 2,
  guarda: 0.1,
};

export const APLICADO: Perfil = {
  nome: 'aplicado',
  quadradosPorSegundo: 5,
  trocarFerramenta: 0.7,
  mirar: 0.4,
  decidir: 0.6,
  moverMapa: 1,
  caminhoNaTela: 24,
  vender: 2,
  comprar: 3,
  abrirOJogo: 2,
  errar: 0.03,
  pausaACada: 180,
  pausaDura: 5,
  porVez: 16,
  rega: true,
  escolhe: 'calcula',
  gostaDeMelhoria: 1,
  seEmMinutos: 5,
  melhoriasPorLote: Infinity,
  guarda: 0.4,
};

export const PERFIS = [DISTRAIDO, APLICADO] as const;
