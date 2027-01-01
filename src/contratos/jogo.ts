import type { Acao } from './acoes';
import type { Estado } from './estado';
import type { Evento } from './eventos';
import type { Regras } from './regras';
import type { HoraDoAparelho } from './tempo';

/**
 * JOGO
 *
 * Guarda o estado atual, aplica as ações e avisa quem estiver ouvindo.
 *
 * Exemplo:
 * ```ts
 * const jogo = criarJogo(regras, regras.estadoInicial(12345, Date.now()));
 * const parar = jogo.aoMudar(({ estado }) => mostrarMoedas(estado.moedas));
 * jogo.executar({ tipo: 'vender', em: Date.now() });
 * parar(); // deixa de ouvir
 * ```
 *
 * DESFAZER
 *
 * Quem começa um gesto avisa com `comecarGesto`, e tudo que vier até o próximo aviso é um gesto só: a
 * varrida inteira, uma compra, uma venda. Vale para qualquer ação, inclusive as que ainda não existem,
 * porque o que se guarda é a fazenda de antes, e não o que foi feito.
 *
 * ```ts
 * jogo.comecarGesto();
 * jogo.executar({ tipo: 'comprarLote', em, lote });
 * if (jogo.podeDesfazer) jogo.desfazer(Date.now()); // sem o lote e com as moedas
 * ```
 *
 * O relógio não volta: o que estava plantado antes continua crescendo. A lista não é salva.
 */
/** Quantos gestos dá para voltar. Do mais antigo em diante, esquece sem avisar. */
export const GESTOS_GUARDADOS = 10;

export interface Jogo {
  readonly estado: Estado;
  /** Aplica na hora e devolve o que aconteceu. Não chame de dentro de um `aoMudar`. */
  executar(acao: Acao): readonly Evento[];
  /**
   * `passarTempo` até `em` sem travar a tela: a noite inteira da fazenda em fatias, com o navegador respirando entre uma
   * e outra: `respirar` devolve a vez a ele, e recebe de 0 a 1 quanto já andou. Quem ouve recebe um aviso só, no fim, como se fosse de uma vez. Ação que chegue no meio espera a conta acabar.
   */
  passarAosPoucos(em: HoraDoAparelho, respirar: (parte: number) => Promise<void>): Promise<void>;
  /** Marca o início de um gesto. Gesto que não muda nada não ocupa lugar na lista. */
  comecarGesto(): void;
  /** Volta a fazenda para antes do último gesto e avisa quem ouve. `false` se não havia o que voltar. */
  desfazer(em: HoraDoAparelho): boolean;
  readonly podeDesfazer: boolean;
  /** Devolve a função que cancela. */
  aoMudar(ouvinte: OuvinteDoJogo): () => void;
}

/** O que vem em `Mudanca.acao` quando a fazenda voltou. Não é uma ação das regras: ninguém a manda. */
export interface Desfazer {
  readonly tipo: 'desfazer';
  readonly em: HoraDoAparelho;
}

/**
 * Num desfazer, `eventos` vem vazio e QUALQUER parte do estado pode ter voltado. Quem redesenha deve comparar
 * `antes` com `estado`, e não confiar no tipo da ação: assim acompanha a ida e a volta com o mesmo código.
 */
export interface Mudanca {
  readonly acao: Acao | Desfazer;
  readonly antes: Estado;
  readonly estado: Estado;
  readonly eventos: readonly Evento[];
}

export type OuvinteDoJogo = (mudanca: Mudanca) => void;

/** Nas fatias que já ficaram para trás, estes são só movimento na tela: ninguém viu. */
const SO_DE_VER: ReadonlySet<Evento['tipo']> = new Set<Evento['tipo']>(['ajudanteFez', 'bichoDeu', 'bichoComeu', 'fabricou', 'entregouPedido', 'caminhoneteSaiu']);

export function criarJogo(regras: Pick<Regras, 'aplicar'> & Partial<Pick<Regras, 'emFatias'>>, inicio: Estado): Jogo {
  let estado = inicio;
  let avisando = false;
  const ouvintes = new Set<OuvinteDoJogo>();
  /** A fazenda antes de cada gesto. Os lotes que não mudaram são os mesmos objetos: quase não ocupa memória. */
  const anteriores: Estado[] = [];
  /** Há um gesto marcado que ainda não mudou nada. */
  let gestoNovo = false;

  function conferir(tipo: string, em: number): void {
    if (avisando) {
      throw new Error(`Ação "${tipo}" mandada de dentro de um aviso: os ouvintes veriam tudo fora de ordem`);
    }
    if (!Number.isFinite(em)) throw new Error(`Ação "${tipo}" sem hora válida`);
  }

  function avisar(mudanca: Mudanca): void {
    avisando = true;
    for (const ouvinte of [...ouvintes]) {
      // Um efeito que falha não pode impedir os outros, muito menos o salvamento.
      try {
        ouvinte(mudanca);
      } catch (erro) {
        console.error(`Falha em quem ouvia "${mudanca.acao.tipo}"`, erro);
      }
    }
    avisando = false;
  }

  /** A volta em andamento: cada passo é uma fatia, e o último avisa. */
  let volta: Generator<number, void> | null = null;
  function* voltar(em: HoraDoAparelho, fatias: NonNullable<ReturnType<Regras['emFatias']>>): Generator<number, void> {
    const antes = estado;
    const eventos: Evento[] = [];
    let depois = fatias.estado;
    for (const [i, hora] of fatias.horas.entries()) {
      const r = regras.aplicar(depois, { tipo: 'passarTempo', em: hora });
      depois = r.estado;
      const ultima = i === fatias.horas.length - 1;
      for (const e of r.eventos) if (ultima || !SO_DE_VER.has(e.tipo)) eventos.push(e);
      if (!ultima) yield (i + 1) / fatias.horas.length;
    }
    estado = depois;
    volta = null;
    avisar({ acao: { tipo: 'passarTempo', em }, antes, estado, eventos });
  }
  const terminarAVolta = (): void => {
    while (volta && !volta.next().done);
  };

  return {
    get estado() {
      return estado;
    },
    async passarAosPoucos(em, respirar) {
      conferir('passarTempo', em);
      terminarAVolta();
      const fatias = regras.emFatias?.(estado, em);
      if (!fatias) return void this.executar({ tipo: 'passarTempo', em });
      const minha = (volta = voltar(em, fatias));
      await respirar(0);
      for (let r = minha.next(); !r.done; r = minha.next()) await respirar(r.value);
    },
    executar(acao) {
      conferir(acao.tipo, acao.em);
      terminarAVolta();
      const antes = estado;
      const resultado = regras.aplicar(antes, acao);
      estado = resultado.estado;
      if (gestoNovo && acao.tipo !== 'passarTempo') {
        // O que o tempo traz (a moeda de uma viagem, por exemplo) pode vir junto, mas não é gesto do jogador.
        const soOTempo = regras.aplicar(antes, { tipo: 'passarTempo', em: acao.em }).estado;
        if (mudouAFazenda(soOTempo, estado)) {
          gestoNovo = false;
          anteriores.push(antes);
          if (anteriores.length > GESTOS_GUARDADOS) anteriores.shift();
        }
      }
      avisar({ acao, antes, estado, eventos: resultado.eventos });
      return resultado.eventos;
    },
    comecarGesto() {
      gestoNovo = true;
    },
    desfazer(em) {
      conferir('desfazer', em);
      terminarAVolta();
      const volta = anteriores.pop();
      if (!volta) return false;
      const antes = estado;
      // O relógio segue de onde está, e quem o leva até `em` são as regras, como em qualquer ação.
      estado = regras.aplicar({ ...volta, relogio: antes.relogio }, { tipo: 'passarTempo', em }).estado;
      gestoNovo = true; // o que vier de um gesto ainda em curso não se mistura com o anterior
      avisar({ acao: { tipo: 'desfazer', em }, antes, estado, eventos: [] });
      return true;
    },
    get podeDesfazer() {
      return anteriores.length > 0;
    },
    aoMudar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
  };
}

/** Se mudou alguma coisa além da hora. Vale para campo novo do estado, sem precisar mexer aqui. */
function mudouAFazenda(antes: Estado, depois: Estado): boolean {
  const campos = new Set([...Object.keys(antes), ...Object.keys(depois)]) as Set<keyof Estado>;
  for (const campo of campos) if (campo !== 'relogio' && antes[campo] !== depois[campo]) return true;
  return false;
}

/** Repete uma sequência de ações. Base dos testes e do robô. */
export function repetir(regras: Pick<Regras, 'aplicar'>, inicio: Estado, acoes: Iterable<Acao>): Estado {
  let estado = inicio;
  for (const acao of acoes) estado = regras.aplicar(estado, acao).estado;
  return estado;
}
