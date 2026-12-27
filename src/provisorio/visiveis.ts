import { ALTURA_DO_QUADRADO, LADO_DO_LOTE, LARGURA_DO_QUADRADO, doMundo, paraMundo, type EnderecoLote, type Ponto } from '../contratos';

/** Lotes que aparecem num retângulo do mundo, do fundo para a frente. */
export function lotesVisiveis(centro: Ponto, largura: number, altura: number): EnderecoLote[] {
  const [meiaLargura, meiaAltura] = [largura / 2, altura / 2];
  const cantos = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, y]) => doMundo({ x: centro.x + x! * meiaLargura, y: centro.y + y! * meiaAltura }));
  const limite = (valores: number[]) =>
    [Math.floor(Math.min(...valores) / LADO_DO_LOTE), Math.floor(Math.max(...valores) / LADO_DO_LOTE)] as const;
  const [x0, x1] = limite(cantos.map((c) => c.x));
  const [y0, y1] = limite(cantos.map((c) => c.y));

  // O retângulo da tela, visto no chão, é um losango: tira os lotes que só estão nas pontas.
  const alcanceX = meiaLargura + (LADO_DO_LOTE * LARGURA_DO_QUADRADO) / 2;
  const alcanceY = meiaAltura + (LADO_DO_LOTE * ALTURA_DO_QUADRADO) / 2;
  const lotes: EnderecoLote[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const meio = paraMundo({ x: (x + 0.5) * LADO_DO_LOTE, y: (y + 0.5) * LADO_DO_LOTE });
      if (Math.abs(meio.x - centro.x) < alcanceX && Math.abs(meio.y - centro.y) < alcanceY) lotes.push({ x, y });
    }
  }
  return lotes.sort((a, b) => a.x + a.y - (b.x + b.y));
}
