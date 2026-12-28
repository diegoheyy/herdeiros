import {
  ErroDeProgresso,
  type Estado,
  type Jogo,
  type Salvamento,
  type SituacaoDoSalvamento,
} from '../contratos';
import { Banco, type Leitura } from './banco';
import { deCodigo, paraCodigo } from './codigo';
import { desempacotar, empacotar, type FormatoDeProgresso } from './formato';
import { FORMATO_V10 } from './v10';

/** O formato em que o jogo salva hoje. */
export const FORMATO_ATUAL: FormatoDeProgresso = FORMATO_V10;

const ESPERA_MS = 1000;
const ESPERA_DEPOIS_DE_FALHA_MS = 5000;

export interface ProgressoAberto {
  /** `null`: não há progresso (ou não deu para ler, e aí `erro` diz por quê). */
  readonly leitura: Leitura | null;
  readonly erro: ErroDeProgresso | null;
  /** Começa a salvar sozinho a cada mudança. Com `erro`, fica desligado, para não apagar nada. */
  ligar(jogo: Jogo): Salvamento;
}

export interface OpcoesDoSalvamento {
  readonly hora: () => number;
  readonly formato?: FormatoDeProgresso;
  readonly nomeDoBanco?: string;
  readonly esperaMs?: number;
  /** Pedido ao navegador para não apagar os dados. Feito uma vez, depois da primeira gravação. */
  readonly pedirPermanencia?: () => Promise<unknown>;
}

export async function abrirProgresso(opcoes: OpcoesDoSalvamento): Promise<ProgressoAberto> {
  const formato = opcoes.formato ?? FORMATO_ATUAL;
  let banco: Banco | null = null;
  let leitura: Leitura | null = null;
  let erro: ErroDeProgresso | null = null;
  try {
    banco = await Banco.abrir(formato, opcoes.nomeDoBanco);
    leitura = await banco.ler();
  } catch (causa) {
    erro =
      causa instanceof ErroDeProgresso
        ? causa
        : new ErroDeProgresso(banco ? 'ilegivel' : 'semLugar', 'Não deu para abrir o progresso', { cause: causa });
  }
  // Convertido de versão antiga conta como não salvo: precisa ser gravado no formato novo.
  const salvo = leitura && leitura.convertidoDe === null ? leitura.estado : null;
  return { leitura, erro, ligar: (jogo) => criarSalvamento(jogo, banco, formato, opcoes, erro === null, salvo) };
}

function criarSalvamento(
  jogo: Jogo,
  banco: Banco | null,
  formato: FormatoDeProgresso,
  opcoes: OpcoesDoSalvamento,
  ligado: boolean,
  salvoAntes: Estado | null,
): Salvamento {
  const espera = opcoes.esperaMs ?? ESPERA_MS;
  const ouvintes = new Set<(situacao: SituacaoDoSalvamento) => void>();
  let salvo = salvoAntes;
  let parado = !ligado;
  let situacao: SituacaoDoSalvamento = parado ? 'desligado' : 'emDia';
  let relogio: ReturnType<typeof setTimeout> | null = null;
  let emCurso: Promise<void> | null = null;
  let permanenciaPedida = false;

  function mudarSituacao(nova: SituacaoDoSalvamento): void {
    if (nova === situacao) return;
    situacao = nova;
    for (const ouvinte of [...ouvintes]) ouvinte(nova);
  }

  function agendar(ms: number): void {
    if (parado || relogio !== null) return;
    relogio = setTimeout(() => {
      relogio = null;
      void salvarAgora();
    }, ms);
  }

  async function gravar(): Promise<void> {
    if (!banco) return;
    const estado = jogo.estado;
    try {
      await banco.gravar(estado, opcoes.hora());
      salvo = estado;
      if (jogo.estado === salvo) mudarSituacao('emDia');
      else agendar(espera);
      if (!permanenciaPedida) {
        permanenciaPedida = true;
        opcoes.pedirPermanencia?.().catch(() => {});
      }
    } catch (erro) {
      if (erro instanceof ErroDeProgresso && erro.motivo === 'outraAba') {
        parado = true;
        mudarSituacao('outraAba');
      } else {
        console.error('Não deu para salvar; a cópia anterior continua guardada', erro);
        mudarSituacao('falhou');
        agendar(ESPERA_DEPOIS_DE_FALHA_MS);
      }
    }
  }

  async function salvarAgora(): Promise<void> {
    while (emCurso) await emCurso;
    if (parado || jogo.estado === salvo) return;
    if (relogio !== null) clearTimeout(relogio);
    relogio = null;
    emCurso = gravar().finally(() => (emCurso = null));
    await emCurso;
  }

  jogo.aoMudar(({ estado }) => {
    if (parado || estado === salvo) return;
    if (situacao === 'emDia') mudarSituacao('pendente');
    agendar(espera);
  });

  async function trocar(novo: Estado): Promise<void> {
    if (!banco) throw new ErroDeProgresso('semLugar', 'O navegador não deixa guardar o progresso');
    await salvarAgora(); // para a cópia de antes ficar com tudo
    while (emCurso) await emCurso;
    const estavaParado = parado;
    parado = true; // nada do jogo atual pode ser gravado por cima do importado
    try {
      await banco.copiarAtual('antes-de-importar');
      await banco.gravar(novo, opcoes.hora());
    } catch (erro) {
      parado = estavaParado;
      agendar(espera);
      throw erro;
    }
    if (relogio !== null) clearTimeout(relogio);
    mudarSituacao('desligado');
  }

  return {
    get situacao() {
      return situacao;
    },
    aoMudarSituacao(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    salvarAgora,
    exportar: () => paraCodigo(empacotar(jogo.estado, opcoes.hora(), formato)),
    importar: async (codigo) => trocar(desempacotar(await deCodigo(codigo), formato)),
    recomecar: trocar,
  };
}
