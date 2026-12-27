import {
  chaveDoLote,
  indiceNoLote,
  loteDoQuadrado,
  type ChaveLote,
  type EnderecoQuadrado,
  type Estado,
  type Lote,
  type Quadrado,
} from '../contratos';
import { reservaCheia } from './gente';
import { eDoJogador } from './precos';

/**
 * Cópia de trabalho de um estado durante uma ação. Com a mão grande são 25 quadrados por vez; aqui
 * cada lote é copiado uma vez só, e apenas se algum quadrado dele mudar. O estado recebido fica
 * intacto, e lote que não mudou continua o mesmo objeto.
 */
export class Rascunho {
  moedas: number;
  /** O salário guardado, que a semente mais cara não usa. */
  readonly reserva: number;
  readonly cesto: Record<string, number>;
  readonly sementes: Record<string, number>;
  private readonly mudados = new Map<ChaveLote, { lote: Lote; quadrados: Quadrado[] }>();

  constructor(private readonly estado: Estado) {
    this.moedas = estado.moedas;
    this.reserva = reservaCheia(estado);
    this.cesto = { ...estado.cesto };
    this.sementes = { ...estado.sementes };
  }

  /** `null` se o quadrado não é do jogador. */
  ler(alvo: EnderecoQuadrado): Quadrado | null {
    if (!eDoJogador(this.estado, alvo)) return null;
    const chave = chaveDoLote(loteDoQuadrado(alvo));
    const lote = this.estado.lotes[chave]!;
    return (this.mudados.get(chave)?.quadrados ?? lote.quadrados)[indiceNoLote(alvo)] ?? null;
  }

  /** Só para quadrado que `ler` devolveu. */
  gravar(alvo: EnderecoQuadrado, quadrado: Quadrado): void {
    const chave = chaveDoLote(loteDoQuadrado(alvo));
    let mudado = this.mudados.get(chave);
    if (!mudado) {
      const lote = this.estado.lotes[chave]!;
      mudado = { lote, quadrados: [...lote.quadrados] };
      this.mudados.set(chave, mudado);
    }
    mudado.quadrados[indiceNoLote(alvo)] = quadrado;
  }

  pronto(): Estado {
    if (this.mudados.size === 0) return this.estado;
    const lotes = { ...this.estado.lotes };
    for (const [chave, { lote, quadrados }] of this.mudados) lotes[chave] = { ...lote, quadrados };
    return { ...this.estado, moedas: this.moedas, cesto: this.cesto, sementes: this.sementes, lotes };
  }
}
