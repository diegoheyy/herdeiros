/**
 * OS NÚMEROS DA SUAVIDADE
 *
 * Tudo que se ajusta depois de sentir o gesto no dedo está aqui, e só aqui. Os tempos são em
 * milissegundos e não dependem de quantos quadros o aparelho faz por segundo.
 *
 * | Se o Diego disser... | Mexer em |
 * |---|---|
 * | "o mapa desliza demais" ou "de menos" | `DESLIZE.dura` |
 * | "a luva está atrasada" ou "grudada" | `LUVA.demora` |
 * | "a luva balança muito" | `LUVA.inclina`, `GOLPE.varia` |
 * | "demora para começar a limpar" | `TOQUE.espera` |
 * | "mexe na horta quando vou andar pelo mapa" | `TOQUE.espera` maior |
 * | "a roda do mouse é lenta" | `RODA.demora` |
 */
export const TOQUE = {
  /** Até esta distância, em px, ainda é toque e não arrasto. O mapa anda mesmo assim. */
  folga: 8,
  /** Com ferramenta: o dedo que andou isto, em px, já está trabalhando. */
  folgaDoTrabalho: 5,
  /** Com ferramenta: quanto o primeiro dedo espera parado, para dar tempo ao segundo. */
  espera: 70,
  /** Dedos mais juntos que isto, em px, contam como se estivessem a esta distância: a pinça não treme. */
  pincaMinima: 24,
} as const;

/** O mapa, depois que o dedo solta em movimento. Percorre `velocidade x dura`: é sempre curto. */
export const DESLIZE = {
  dura: 170,
  /** Em px por ms. Mais depressa que isto não desliza mais longe. */
  maxima: 1.8,
  /** Mais devagar que isto ao soltar, não desliza. */
  minima: 0.08,
  /** Mais devagar que isto, parou. */
  parada: 0.015,
  /** A velocidade é a dos últimos instantes do gesto. */
  janela: 90,
  /** Dedo parado por este tempo antes de soltar: quis deixar o mapa ali. */
  descanso: 55,
  /** Se nesses instantes o zoom mudou mais que esta parte, era pinça: não desliza. */
  semZoom: 0.04,
} as const;

/** A luva é desenhada um pouco atrás do dedo. O trabalho não: ele é sempre onde o dedo está. */
export const LUVA = {
  demora: 38,
  /** Quanto inclina, em radianos, por px por ms de velocidade para o lado. */
  inclina: 0.16,
  inclinacaoMaxima: 0.24,
  /** Em quanto tempo a inclinação chega e volta. */
  demoraDaInclinacao: 90,
} as const;

/** O golpe da luva a cada quadrado. Arrastando, um emenda no outro, no ritmo dos quadrados. */
export const GOLPE = {
  dura: 270,
  /** Arrastando depressa, o golpe encurta até isto. */
  rapido: 165,
  /** Quanto um golpe difere do outro em força. 0 é sempre igual. */
  varia: 0.22,
} as const;

/** Quadrados feitos no mesmo instante respondem um depois do outro, e não todos de uma vez. */
export const CADENCIA = {
  passo: 26,
  /** O último não espera mais que isto. */
  atrasoMaximo: 150,
} as const;

/** Zoom da roda do mouse: cada clique da roda chega macio. A pinça segue o dedo direto. */
export const RODA = {
  demora: 55,
} as const;
