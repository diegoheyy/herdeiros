/**
 * O que é deste aparelho, e não da fazenda: som ligado e dicas já vistas. Se o navegador não deixar
 * guardar, vale só até fechar.
 */
export function lembrar(chave: string): string | null {
  try {
    return localStorage.getItem(`herdeiros.${chave}`);
  } catch {
    return null;
  }
}

export function guardar(chave: string, valor: string | null): void {
  try {
    if (valor === null) localStorage.removeItem(`herdeiros.${chave}`);
    else localStorage.setItem(`herdeiros.${chave}`, valor);
  } catch {
    // Janela anônima ou aparelho cheio: não vale interromper o jogo por isto.
  }
}
