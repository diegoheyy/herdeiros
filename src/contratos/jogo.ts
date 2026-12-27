import type { Acao } from './acoes';
import type { Estado } from './estado';
import type { Evento } from './eventos';
import type { Regras } from './regras';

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
 */
export interface Jogo {
  readonly estado: Estado;
  /** Aplica na hora e devolve o que aconteceu. Não chame de dentro de um `aoMudar`. */
  executar(acao: Acao): readonly Evento[];
  /** Devolve a função que cancela. */
  aoMudar(ouvinte: OuvinteDoJogo): () => void;
}

export interface Mudanca {
  readonly acao: Acao;
  readonly antes: Estado;
  readonly estado: Estado;
  readonly eventos: readonly Evento[];
}

export type OuvinteDoJogo = (mudanca: Mudanca) => void;

export function criarJogo(regras: Pick<Regras, 'aplicar'>, inicio: Estado): Jogo {
  let estado = inicio;
  let avisando = false;
  const ouvintes = new Set<OuvinteDoJogo>();

  return {
    get estado() {
      return estado;
    },
    executar(acao) {
      if (avisando) {
        throw new Error(`Ação "${acao.tipo}" mandada de dentro de um aviso: os ouvintes veriam tudo fora de ordem`);
      }
      if (!Number.isFinite(acao.em)) throw new Error(`Ação "${acao.tipo}" sem hora válida`);

      const antes = estado;
      const resultado = regras.aplicar(antes, acao);
      estado = resultado.estado;

      avisando = true;
      for (const ouvinte of [...ouvintes]) {
        // Um efeito que falha não pode impedir os outros, muito menos o salvamento.
        try {
          ouvinte({ acao, antes, estado, eventos: resultado.eventos });
        } catch (erro) {
          console.error(`Falha em quem ouvia "${acao.tipo}"`, erro);
        }
      }
      avisando = false;
      return resultado.eventos;
    },
    aoMudar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
  };
}

/** Repete uma sequência de ações. Base dos testes e do robô. */
export function repetir(regras: Pick<Regras, 'aplicar'>, inicio: Estado, acoes: Iterable<Acao>): Estado {
  let estado = inicio;
  for (const acao of acoes) estado = regras.aplicar(estado, acao).estado;
  return estado;
}
