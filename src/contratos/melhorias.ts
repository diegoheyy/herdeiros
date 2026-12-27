/**
 * MELHORIAS E FERRAMENTAS
 *
 * A melhoria tem só o nível guardado, e 0 é como se começa. Preço e efeito saem das regras.
 *
 * Exemplo:
 * ```ts
 * estado.melhorias.mao;                  // 0
 * regras.precoDaMelhoria(estado, 'mao'); // um preço, ou null se já está no máximo
 * regras.alcance(estado, 'cesto');       // 1: pega um quadrado de cada vez
 * ```
 */
export const MELHORIAS = ['mao', 'cesto', 'regador'] as const;
export type IdMelhoria = (typeof MELHORIAS)[number];
export type NiveisDasMelhorias = Readonly<Record<IdMelhoria, number>>;

/**
 * O que está na mão. `livre` move o mapa; as outras fazem a ação ao lado:
 * foice → limpar, enxada → preparar, semente → plantar, regador → regar, cesto → colher.
 */
export const FERRAMENTAS = ['livre', 'foice', 'enxada', 'semente', 'regador', 'cesto'] as const;
export type IdFerramenta = (typeof FERRAMENTAS)[number];
