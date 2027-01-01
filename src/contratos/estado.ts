import type { Bichos } from './bichos';
import type { Campo } from './campo';
import type { Lote, Quadrado } from './lote';
import type { NivelDaCasa } from './casa';
import type { Galinheiro } from './galinha';
import type { Gente } from './gente';
import type { Industria } from './industria';
import {
  chaveDoLote,
  indiceNoLote,
  loteDoQuadrado,
  type ChaveLote,
  type EnderecoLote,
  type EnderecoQuadrado,
} from './medidas';
import type { NiveisDasMelhorias } from './melhorias';
import type { Metas } from './metas';
import type { Natureza } from './natureza';
import type { Negocio } from './negocio';
import type { Produtos, Quantidades } from './planta';
import type { QuartosDoJogador } from './quarto';
import type { Sede } from './sede';
import type { Relogio } from './tempo';
import type { Totais } from './totais';
import type { Viagem } from './viagem';

/**
 * ESTADO
 *
 * A fazenda inteira num objeto somente leitura, só com dados simples. É isto que vai para o
 * salvamento. O que é da tela (câmera, ferramenta na mão, som ligado) NÃO entra aqui.
 *
 * `lotes` só tem os lotes comprados ou mexidos. Não leia `estado.lotes` direto: use `regras.lote`,
 * que também sabe dos lotes que ninguém tocou.
 *
 * Exemplo:
 * ```ts
 * const lote = regras.lote(jogo.estado, { x: 1, y: 0 });
 * const novo = comLote(estado, { ...lote, dono: true });
 * ```
 *
 * Campo novo aqui muda o formato salvo: ver "Mudar o formato" em `src/salvar/LEIAME.md`.
 */
export interface Estado {
  /** Número que faz nascer o mundo. Inteiro de 0 a 2^32 - 1; não muda nunca. */
  readonly semente: number;
  readonly relogio: Relogio;
  /** Sempre inteiro. */
  readonly moedas: number;
  /** Colhido e ainda não vendido. */
  readonly cesto: Produtos;
  /** Sementes ganhas. `plantar` gasta daqui primeiro e só cobra moedas quando acabam. */
  readonly sementes: Quantidades;
  readonly melhorias: NiveisDasMelhorias;
  /** Quais dos 4 quartos do lote (0, 0) são do jogador. */
  readonly quartos: QuartosDoJogador;
  readonly casa: NivelDaCasa;
  readonly galinheiro: Galinheiro;
  /** `null` com a caminhonete na porteira. */
  readonly viagem: Viagem | null;
  /** Pedidos, paiol, preços e licenças. Ausente: ainda não abriram (ver `negocio.ts`). */
  readonly negocio?: Negocio;
  /** Os ajudantes (Etapa 3). Ausente: ninguém foi contratado. */
  readonly gente?: Gente;
  /** Vaca, porco, abelha e adubo (Etapa 4). Ausente: nenhuma licença de bicho. */
  readonly bichos?: Bichos;
  /** Setores, estradas, pomar e veículos (Etapa 5). */
  readonly campo?: Campo;
  /** Fábricas e marca (Etapa 6). Ausente: nenhuma fábrica. */
  readonly industria?: Industria;
  /** Água, energia e força do solo (Etapa 7). Ausente: nada disso ainda. */
  readonly natureza?: Natureza;
  /** As metas da fazenda e quantas já se cumpriram (Etapa 7). Ausente: ainda não apareceram. */
  readonly metas?: Metas;
  /** Pedaços a mais do quintal e prédios da casa fora do lugar de nascença. Ausente: tudo como nasceu. */
  readonly sede?: Sede;
  /** O que já se produziu e vendeu. Ausente: esta fazenda não conta. */
  readonly totais?: Totais;
  readonly lotes: Readonly<Record<ChaveLote, Lote>>;
}

/** O lote guardado, ou `undefined` se ninguém mexeu nele. */
export function loteGuardado(estado: Estado, endereco: EnderecoLote): Lote | undefined {
  return estado.lotes[chaveDoLote(endereco)];
}

/** Os lotes comprados. Todo lote do jogador está guardado, então não falta nenhum. */
export function lotesDoJogador(estado: Estado): Lote[] {
  return Object.values(estado.lotes).filter((lote) => lote.dono);
}

/** Outro estado, com este lote no lugar do que havia. */
export function comLote(estado: Estado, lote: Lote): Estado {
  return { ...estado, lotes: { ...estado.lotes, [chaveDoLote(lote)]: lote } };
}

/** O quadrado dentro do seu lote. Dá erro se o lote for outro: seria mexer no lugar errado. */
export function quadradoNoLote(lote: Lote, endereco: EnderecoQuadrado): Quadrado {
  const quadrado = lote.quadrados[indiceConferido(lote, endereco)];
  if (!quadrado) throw new Error(`Lote ${chaveDoLote(lote)} incompleto`);
  return quadrado;
}

/** Outro lote, com este quadrado trocado. */
export function comQuadrado(lote: Lote, endereco: EnderecoQuadrado, quadrado: Quadrado): Lote {
  return { ...lote, quadrados: lote.quadrados.with(indiceConferido(lote, endereco), quadrado) };
}

function indiceConferido(lote: Lote, endereco: EnderecoQuadrado): number {
  const certo = chaveDoLote(loteDoQuadrado(endereco));
  if (certo !== chaveDoLote(lote)) {
    throw new Error(`O quadrado ${endereco.x},${endereco.y} é do lote ${certo}, não do ${chaveDoLote(lote)}`);
  }
  return indiceNoLote(endereco);
}
