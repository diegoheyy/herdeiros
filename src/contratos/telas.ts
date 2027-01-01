import type { IdPredio } from './sede';
import type { IdLugar } from './bichos';
import type { IndiceDeFiguras } from './figuras';
import type { IdFabrica } from './industria';
import type { ChaveQuarto } from './gente';
import type { Jogo } from './jogo';
import type { IdMapa, IdObra } from './natureza';
import type { EnderecoLote, EnderecoQuadrado, Ponto } from './medidas';
import type { IdFerramenta } from './melhorias';
import type { IdCultura } from './planta';
import type { Regras } from './regras';
import type { Salvamento } from './salvamento';
import type { HoraDoAparelho } from './tempo';

/**
 * MUNDO E TELA
 *
 * Duas camadas uma sobre a outra, feitas por chats diferentes. O **mundo** (Mundo e mão) é o mapa
 * desenhado e os gestos; a **tela** (Tela e som) são moedas, botões e compras, em HTML por cima.
 * Uma só fala com a outra pelo que está aqui; quem liga as duas é `src/main.ts`:
 *
 * ```ts
 * const mundo = await criarMundo({ raiz, jogo, regras, figuras, hora: Date.now });
 * const tela = criarTela({ raiz, jogo, regras, mundo, salvamento, hora: Date.now });
 * ```
 *
 * Na tela, a camada HTML usa `pointer-events: none`, e só os botões aceitam toque: o resto do dedo
 * precisa chegar ao mapa.
 */
export interface Mundo {
  readonly camera: Camera;
  /** O que está na mão. A tela chama quando o jogador escolhe; o mundo troca a mão e o gesto. */
  usar(selecao: Selecao): void;
  /** Põe o centro do lote no centro da tela, sem animação. */
  irPara(lote: EnderecoLote): void;
  /** Onde está o centro do quadrado, em px do CSS. Serve para dica, preço e moeda que voa. */
  pontoNaTela(quadrado: EnderecoQuadrado): Ponto;
  /** Toque curto com a mão livre (sem arrastar). É como se abre a compra de um lote. */
  aoTocar(ouvinte: (toque: Toque) => void): () => void;
  /** Quantos lotes estão desenhados agora. Vai para o medidor. */
  readonly lotesDesenhados: number;
  /** A arte não baixou inteira, e parte do mapa está em formas lisas. */
  readonly semArte: boolean;
  /** Pontos desenhados por ponto da tela: cai sozinho em aparelho sem fôlego. */
  readonly resolucao: number;
  /** Para os testes: o lugar das nuvens é conta do horário, e aqui se fixa. */
  porNuvens(onde: 'naTela' | 'fora'): void;
  /** A caminhonete saiu para vender, e se a vaga dela está na tela. Fora da tela, quem conta é o botão Vender. */
  readonly caminhonete: { readonly naEstrada: boolean; readonly aVista: boolean };
  /** Onde está o desenho de uma coisa da sede, em px do CSS. */
  sedeNaTela(coisa: CoisaDaSede): Ponto;
  /** Põe esta coisa da casa no meio da tela. O quintal não cabe inteiro no celular. */
  irAteCoisa(coisa: CoisaDaSede): void;
  /** Onde está o ajudante `i`, em px do CSS. */
  ajudanteNaTela(i: number): Ponto;
  /** Mostra a área do ajudante (o do painel aberto); `null` some com ela. `nomes` vai na plaquinha. */
  mostrarArea(ajudante: number | null): void;
  /** Leva o mapa até onde o ajudante está. Só quando o jogador pede. */
  irAteAjudante(i: number): void;
  /** Enquanto houver pintura, o dedo marca quartos em vez de trabalhar ou mover o mapa. `null` acaba. */
  pintar(pintura: Pintura | null): void;
  /** Desenha o que se está para pôr (curral, chiqueiro ou caixa de abelha); `null` tira. */
  previa(previa: PreviaDeBicho | null): void;
  /** Etapa 5: o que o mapa mostra enquanto se desenha um setor, uma estrada ou um pomar. */
  campo(vista: VistaDoCampo | null): void;
  /** Leva o mapa até o quadrado. Só quando o jogador pede. */
  irAteQuadrado(quadrado: EnderecoQuadrado): void;
  /** Afasta o mapa até a fazenda aparecer em setores. */
  verDeLonge(): void;
  destruir(): void;
}

export interface VistaDoCampo {
  /** Com isto, arrastar o dedo desenha em vez de andar com o mapa. `comeco`: primeiro quadrado da passada. */
  readonly traco: ((quadrado: EnderecoQuadrado, comeco: boolean) => void) | null;
  /** Losangos marcados no chão: a prévia. */
  readonly marcas: readonly { readonly quadrado: EnderecoQuadrado; readonly lado: number; readonly cor: number }[];
  /** Estrada ainda não confirmada. */
  readonly estrada: readonly EnderecoQuadrado[];
  /** Setores coloridos e com nome, de perto e de longe. Sem isto, de longe só há as placas. */
  readonly setores: boolean;
  /** Etapa 7: em vez das cores das áreas, as de `regras.mapaColorido`, com um sinal no pior ponto. Ausente ou 'setores': como sempre. */
  readonly mapa?: IdMapa;
}

/** `quadrado`: o da caixa, ou o canto de cima do quarto. `serve`: se as regras aceitam ali. */
export interface PreviaDeBicho {
  readonly o: IdLugar | 'colmeia' | IdFabrica | IdPredio | IdObra;
  readonly quadrado: EnderecoQuadrado;
  readonly serve: boolean;
  /** Obra que muda de lugar: o id dela. No irrigador, o mapa mostra o alcance em volta, pelo nível dela. */
  readonly qual?: number;
}

/** A área de um ajudante sendo pintada: avisa cada quarto por onde o dedo passa. */
export interface Pintura {
  readonly ajudante: number;
  /** `comeco`: primeiro quarto desta passada do dedo, que decide se ela marca ou desmarca. */
  aoPassar(quarto: ChaveQuarto, comeco: boolean): void;
}

/** Exemplo: `{ ferramenta: 'semente', cultura: 'milho' }`. A cultura só conta com `semente`. */
export interface Selecao {
  readonly ferramenta: IdFerramenta;
  readonly cultura: IdCultura;
  /** Com o regador: pôr adubo em vez de água. */
  readonly adubo?: boolean;
}

/** Só o dedo do jogador muda a câmera: arrastando, e no deslize curto que vem depois de soltar em movimento. */
export interface Camera {
  /** Ponto no centro da tela, em quadrados e com fração. */
  readonly centro: Ponto;
  /** 1 = um quadrado com 128 px de largura. */
  readonly zoom: number;
}

export interface Toque {
  /** Só na vista de longe: o setor debaixo do dedo. */
  readonly setor?: number | null;
  readonly quadrado: EnderecoQuadrado;
  readonly lote: EnderecoLote;
  /** Em px do CSS. */
  readonly naTela: Ponto;
  /** O desenho da sede debaixo do dedo, se houver um. */
  readonly coisa: CoisaDaSede | null;
  /** O ajudante debaixo do dedo, se houver um. */
  readonly ajudante: number | null;
  /** O lugar de bicho ou a caixa debaixo do dedo; no lugar, `quadrado` é o canto do quarto. */
  readonly bicho: { readonly o: IdLugar | 'colmeia' | 'esterqueira'; readonly quadrado: EnderecoQuadrado } | null;
  /** A fábrica debaixo do dedo, ou o balão dela. */
  readonly fabrica?: IdFabrica | null;
  /** Um trator sem motorista: a posição em `campo.tratores`. */
  readonly trator?: number | null;
  /** Uma obra de água ou energia: o id dela. */
  readonly obra?: number | null;
  /** O sinal do pior ponto do mapa colorido. */
  readonly pior?: boolean;
}

export type CoisaDaSede = 'casa' | 'galinheiro' | 'ninho' | 'comedouro' | 'galinha' | 'caminhonete' | 'quadro' | 'paiol' | 'esterqueira';

export interface OpcoesDoMundo {
  readonly raiz: HTMLElement;
  readonly jogo: Jogo;
  readonly regras: Regras;
  /** `null` se não deu para baixar: o mapa sai em formas lisas. */
  readonly figuras: IndiceDeFiguras | null;
  readonly hora: () => HoraDoAparelho;
}
export type CriarMundo = (opcoes: OpcoesDoMundo) => Promise<Mundo>;

export interface Tela {
  /** Recado curto para o jogador, que some sozinho. */
  avisar(texto: string): void;
  /** A conta do tempo fora está andando: de 0 a 1, e `null` quando acaba. Cobre o mapa, para o dedo esperar. */
  esperar(parte: number | null): void;
  destruir(): void;
}

export interface OpcoesDaTela {
  readonly raiz: HTMLElement;
  readonly jogo: Jogo;
  readonly regras: Regras;
  readonly mundo: Mundo;
  readonly salvamento: Salvamento;
  readonly hora: () => HoraDoAparelho;
}
export type CriarTela = (opcoes: OpcoesDaTela) => Tela;
