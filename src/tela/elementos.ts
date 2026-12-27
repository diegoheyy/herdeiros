type Filho = Node | string | null | false | undefined;
type Atributos = Readonly<Record<string, string | number | boolean | ((evento: Event) => void) | undefined>>;

/**
 * Cria um elemento. `aoClicar` vira evento; `true` escreve o atributo vazio; `false` não escreve.
 *
 * ```ts
 * el('button', { type: 'button', class: 'botao', aoClicar: vender }, 'Vender');
 * ```
 */
export function el<T extends keyof HTMLElementTagNameMap>(
  nome: T,
  atributos: Atributos = {},
  ...filhos: Filho[]
): HTMLElementTagNameMap[T] {
  const elemento = document.createElement(nome);
  for (const [chave, valor] of Object.entries(atributos)) {
    if (valor === undefined || valor === false) continue;
    if (typeof valor === 'function') elemento.addEventListener('click', valor);
    else elemento.setAttribute(chave, valor === true ? '' : String(valor));
  }
  elemento.append(...filhos.filter((f): f is Node | string => Boolean(f)));
  return elemento;
}

/** Só escreve quando muda: isto roda a cada quadrado de um arrasto. */
export function escrever(elemento: Element, texto: string): void {
  if (elemento.textContent !== texto) elemento.textContent = texto;
}
