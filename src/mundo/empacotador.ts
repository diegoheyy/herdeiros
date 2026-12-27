/** Guarda desenhos soltos numa folha grande, para o mapa todo sair em poucas ordens de desenho. */
/** Vão entre desenhos: sem ele, de longe, a cor de um vaza para o vizinho. */
const VAO = 10;

interface Lugar {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

export class Empacotador {
  #pedacos: HTMLCanvasElement[] = [];

  constructor(private readonly largura = 2048) {}

  /**
   * Desenha numa tela com a origem no apoio, apara as sobras e guarda. As medidas são em unidades do
   * desenho; `apoio` volta em pixels da folha, contado do canto do recorte.
   */
  guardar(
    esquerda: number,
    cima: number,
    direita: number,
    baixo: number,
    escala: number,
    desenhar: (c: CanvasRenderingContext2D) => void,
  ): { id: number; apoio: { x: number; y: number } } {
    const rascunho = document.createElement('canvas');
    rascunho.width = Math.ceil((direita - esquerda) * escala);
    rascunho.height = Math.ceil((baixo - cima) * escala);
    const c = rascunho.getContext('2d', { willReadFrequently: true })!;
    c.scale(escala, escala);
    c.translate(-esquerda, -cima);
    desenhar(c);

    const { x, y, largura, altura } = aparar(c, rascunho.width, rascunho.height);
    const tela = document.createElement('canvas');
    tela.width = largura;
    tela.height = altura;
    tela.getContext('2d')!.drawImage(rascunho, -x, -y);
    this.#pedacos.push(tela);
    return { id: this.#pedacos.length - 1, apoio: { x: -esquerda * escala - x, y: -cima * escala - y } };
  }

  /** Arruma tudo em prateleiras, do mais alto ao mais baixo, numa folha só: figura e sombra têm de ficar juntas. */
  fechar(): { tela: HTMLCanvasElement; lugar: (id: number) => Lugar } {
    const lugares: Lugar[] = [];
    let [x, y, prateleira] = [VAO, VAO, 0];
    const ordem = this.#pedacos.map((tela, id) => ({ tela, id })).sort((a, b) => b.tela.height - a.tela.height);
    for (const { tela, id } of ordem) {
      if (x + tela.width + VAO > this.largura) [x, y, prateleira] = [VAO, y + prateleira, 0];
      prateleira = Math.max(prateleira, tela.height + VAO);
      lugares[id] = { x, y, largura: tela.width, altura: tela.height };
      x += tela.width + VAO;
    }
    const folha = document.createElement('canvas');
    folha.width = this.largura;
    folha.height = y + prateleira;
    const c = folha.getContext('2d')!;
    for (const { tela, id } of ordem) c.drawImage(tela, lugares[id]!.x, lugares[id]!.y);
    this.#pedacos = [];
    return { tela: folha, lugar: (id) => lugares[id]! };
  }
}

function aparar(c: CanvasRenderingContext2D, w: number, h: number): { x: number; y: number; largura: number; altura: number } {
  const pontos = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer); // 0 é transparente
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (pontos[y * w + x] === 0) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? { x: 0, y: 0, largura: 1, altura: 1 } : { x: x0, y: y0, largura: x1 - x0 + 1, altura: y1 - y0 + 1 };
}
