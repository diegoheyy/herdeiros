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

/**
 * Encolhe a letra da caixa (`--encolhe`, usado no CSS) até o conteúdo caber na largura. O número de
 * moedas não tem limite, e a letra muda de aparelho para aparelho: contar com a sorte cortaria botão.
 */
export function caber(caixa: HTMLElement): void {
  caixa.style.removeProperty('--encolhe');
  for (let parte = 0.94; caixa.scrollWidth > caixa.clientWidth && parte > 0.6; parte -= 0.06) {
    caixa.style.setProperty('--encolhe', parte.toFixed(2));
  }
}

/** Só escreve quando muda: isto roda a cada quadrado de um arrasto. */
export function escrever(elemento: Element, texto: string): void {
  if (elemento.textContent !== texto) elemento.textContent = texto;
}
