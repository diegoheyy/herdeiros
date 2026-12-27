import type { EnderecoQuadrado, Ponto } from '../contratos';

/**
 * Quadrados por onde o dedo passou entre dois pontos do chão, na ordem e sem pular nenhum. No celular,
 * um arrasto rápido chega com vários quadrados de distância entre um aviso e o outro.
 *
 * Raspar a quina de um quadrado não conta: o dedo precisa entrar um pouco nele. Sem isso, um arrasto
 * reto plantaria também os vizinhos de cima e de baixo.
 */
const QUINA = 0.07;

export function quadradosNoCaminho(de: Ponto, ate: Ponto): readonly EnderecoQuadrado[] {
  let x = Math.floor(de.x);
  let y = Math.floor(de.y);
  const [fimX, fimY] = [Math.floor(ate.x), Math.floor(ate.y)];
  const [dx, dy] = [ate.x - de.x, ate.y - de.y];
  const [passoX, passoY] = [Math.sign(dx), Math.sign(dy)];
  // Em que parte do caminho (0 a 1) se cruza a próxima linha da grade, em cada sentido.
  const [porX, porY] = [Math.abs(1 / dx), Math.abs(1 / dy)];
  let proximoX = dx === 0 ? Infinity : (passoX > 0 ? x + 1 - de.x : de.x - x) * porX;
  let proximoY = dy === 0 ? Infinity : (passoY > 0 ? y + 1 - de.y : de.y - y) * porY;

  const lista: EnderecoQuadrado[] = [];
  let faltam = Math.abs(fimX - x) + Math.abs(fimY - y);
  for (;;) {
    if (entra(de, dx, dy, x, y)) lista.push({ x, y });
    if (faltam-- <= 0) return lista;
    if ((proximoX <= proximoY && x !== fimX) || y === fimY) {
      x += passoX;
      proximoX += porX;
    } else {
      y += passoY;
      proximoY += porY;
    }
  }
}

/** Se o caminho passa pelo miolo do quadrado. */
function entra(de: Ponto, dx: number, dy: number, x: number, y: number): boolean {
  let [t0, t1] = [0, 1];
  for (const [inicio, d, canto] of [[de.x, dx, x] as const, [de.y, dy, y] as const]) {
    const [a, b] = [canto + QUINA - inicio, canto + 1 - QUINA - inicio];
    if (d === 0) {
      if (a > 0 || b < 0) return false;
      continue;
    }
    t0 = Math.max(t0, Math.min(a / d, b / d));
    t1 = Math.min(t1, Math.max(a / d, b / d));
  }
  return t0 <= t1;
}
