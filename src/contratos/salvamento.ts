import type { Estado } from './estado';

/**
 * SALVAMENTO, visto pela tela
 *
 * O jogo se salva sozinho; a tela só mostra a situação e oferece copiar e colar o código.
 * Quem faz: `src/salvar/`.
 *
 * Exemplo:
 * ```ts
 * const codigo = await salvamento.exportar();       // "HERDEIROS1.H4sIAAAA..."
 * await navigator.clipboard.writeText(codigo);
 *
 * await salvamento.importar(codigoColado);          // dá ErroDeProgresso se o código não servir
 * location.reload();                                // sempre: o jogo recomeça do progresso novo
 * ```
 */
export interface Salvamento {
  readonly situacao: SituacaoDoSalvamento;
  aoMudarSituacao(ouvinte: (situacao: SituacaoDoSalvamento) => void): () => void;
  /** Grava já, sem esperar. Não dá erro: o resultado aparece em `situacao`. */
  salvarAgora(): Promise<void>;
  exportar(): Promise<string>;
  /**
   * Troca o progresso pelo do código e para de salvar o atual, que fica guardado à parte.
   * Depois disso é preciso recarregar a página.
   */
  importar(codigo: string): Promise<void>;
  /** Troca o progresso por uma fazenda nova. No resto, igual a `importar`: a de antes fica guardada à parte. */
  recomecar(nova: Estado): Promise<void>;
}

export type SituacaoDoSalvamento =
  | 'emDia'
  | 'pendente'
  /** Última gravação falhou (aparelho cheio, por exemplo). A cópia anterior está inteira. */
  | 'falhou'
  /** O jogo foi salvo por outra aba. Esta parou, para não apagar o que a outra fez. */
  | 'outraAba'
  /** Sem onde salvar, ou o progresso guardado não pôde ser lido e não deve ser apagado. */
  | 'desligado';

export type MotivoDoErroDeProgresso =
  /** Texto que não é um código do jogo, ou veio cortado. */
  | 'codigoInvalido'
  /** Os dados não fazem sentido. */
  | 'ilegivel'
  /** Foi salvo por uma versão mais nova do jogo: falta atualizar a página. */
  | 'versaoMaisNova'
  | 'outraAba'
  /** O navegador não deixa guardar nada (janela anônima, por exemplo). */
  | 'semLugar';

export class ErroDeProgresso extends Error {
  override readonly name = 'ErroDeProgresso';
  constructor(
    readonly motivo: MotivoDoErroDeProgresso,
    detalhe: string,
    opcoes?: ErrorOptions,
  ) {
    super(detalhe, opcoes);
  }
}
