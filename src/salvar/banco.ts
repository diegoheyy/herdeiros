import { ErroDeProgresso, type Estado, type Lote } from '../contratos';
import { desempacotar, type FormatoDeProgresso, type ProgressoBruto } from './formato';

/**
 * O PROGRESSO NO APARELHO (IndexedDB)
 *
 * Há duas vagas, A e B, cada uma com um progresso inteiro, e um ponteiro que diz qual vale.
 * Cada gravação escreve na vaga que NÃO vale e só então vira o ponteiro, tudo ou nada: se faltar
 * espaço ou o aparelho desligar no meio, a anterior continua valendo, intacta.
 * Em cada vaga só são escritos os lotes diferentes dos que já estavam nela.
 */
type Vaga = 'A' | 'B';
const outra = (vaga: Vaga): Vaga => (vaga === 'A' ? 'B' : 'A');

interface Ponteiro {
  vaga: Vaga;
  /** Sobe a cada gravação. Se não for o esperado, outra aba gravou. */
  numero: number;
}

interface CapaGuardada {
  versao: number;
  salvoEm: number;
  cabecalho: unknown;
  quantosLotes: number;
}

export interface Leitura {
  readonly estado: Estado;
  /** A gravação mais nova estava com defeito e foi aberta a anterior. */
  readonly recuperado: boolean;
  /** Versão antiga de onde veio, se foi preciso converter. */
  readonly convertidoDe: number | null;
}

const TUDO = ['controle', 'capas', 'lotes'] as const;

export class Banco {
  /** Vaga com o último progresso bom. A próxima gravação vai para a outra. */
  #boa: Vaga = 'B';
  #numero = 0;
  /** Lotes que sabemos estar em cada vaga; `null` é não saber, e a vaga é reescrita inteira. */
  #conhecidos: Record<Vaga, Estado['lotes'] | null> = { A: null, B: null };

  private constructor(
    private readonly db: IDBDatabase,
    private readonly formato: FormatoDeProgresso,
  ) {
    // Uma versão futura do banco, em outra aba, não pode ficar presa esperando esta fechar.
    db.onversionchange = () => db.close();
  }

  static async abrir(formato: FormatoDeProgresso, nome = 'herdeiros'): Promise<Banco> {
    const pedidoDeAbertura = indexedDB.open(nome, 1);
    pedidoDeAbertura.onupgradeneeded = () => {
      for (const deposito of [...TUDO, 'copias']) pedidoDeAbertura.result.createObjectStore(deposito);
    };
    return new Banco(await resposta(pedidoDeAbertura), formato);
  }

  fechar(): void {
    this.db.close();
  }

  /** `null` se nunca houve progresso. */
  async ler(): Promise<Leitura | null> {
    const ponteiro = await this.#lerPonteiro();
    if (!ponteiro) return null;
    this.#numero = ponteiro.numero;
    this.#boa = ponteiro.vaga;

    try {
      return await this.#abrirVaga(ponteiro.vaga, false);
    } catch (erro) {
      // Versão mais nova não é defeito: abrir a anterior faria o jogador voltar no tempo.
      if (erro instanceof ErroDeProgresso && erro.motivo === 'versaoMaisNova') throw erro;
      try {
        const leitura = await this.#abrirVaga(outra(ponteiro.vaga), true);
        console.warn('Última gravação com defeito; aberta a anterior.', erro);
        this.#boa = outra(ponteiro.vaga);
        return leitura;
      } catch {
        throw erro;
      }
    }
  }

  async gravar(estado: Estado, salvoEm: number): Promise<void> {
    const alvo = outra(this.#boa);
    const numero = this.#numero + 1;
    const transacao = this.db.transaction(TUDO, 'readwrite');
    const terminou = fim(transacao);
    terminou.catch(() => {}); // Tratado no await lá embaixo; aqui só evita aviso duplicado.

    try {
      const controle = transacao.objectStore('controle');
      const ponteiro = (await resposta(controle.get('ponteiro'))) as Ponteiro | undefined;
      if ((ponteiro?.numero ?? 0) !== this.#numero) {
        throw new ErroDeProgresso('outraAba', 'O progresso foi salvo por outra aba');
      }

      const lotes = transacao.objectStore('lotes');
      const conhecidos = this.#conhecidos[alvo];
      if (!conhecidos) lotes.delete(todosDaVaga(alvo));
      let quantosLotes = 0;
      for (const [chave, lote] of Object.entries(estado.lotes) as [keyof Estado['lotes'], Lote][]) {
        quantosLotes++;
        if (conhecidos?.[chave] !== lote) lotes.put(this.formato.guardarLote(lote), [alvo, chave]);
      }
      for (const chave of Object.keys(conhecidos ?? {}) as (keyof Estado['lotes'])[]) {
        if (!estado.lotes[chave]) lotes.delete([alvo, chave]);
      }

      const capa: CapaGuardada = {
        versao: this.formato.versao,
        salvoEm,
        cabecalho: this.formato.guardarCabecalho(estado),
        quantosLotes,
      };
      transacao.objectStore('capas').put(capa, alvo);
      controle.put({ vaga: alvo, numero } satisfies Ponteiro, 'ponteiro');
    } catch (erro) {
      try {
        transacao.abort();
      } catch {
        // Já tinha sido desfeita pelo navegador.
      }
      throw erro;
    }

    await terminou;
    this.#boa = alvo;
    this.#numero = numero;
    this.#conhecidos[alvo] = estado.lotes;
  }

  /** Guarda à parte o progresso que vale agora, do jeito que está, antes de trocá-lo por outro. */
  async copiarAtual(nome: string): Promise<void> {
    const ponteiro = await this.#lerPonteiro();
    if (!ponteiro) return;
    await this.guardarCopia(nome, await this.#lerBruto(ponteiro.vaga));
  }

  async guardarCopia(nome: string, progresso: ProgressoBruto): Promise<void> {
    const transacao = this.db.transaction('copias', 'readwrite');
    transacao.objectStore('copias').put(progresso, nome);
    await fim(transacao);
  }

  async lerCopia(nome: string): Promise<ProgressoBruto | undefined> {
    return resposta(this.db.transaction('copias').objectStore('copias').get(nome)) as Promise<ProgressoBruto | undefined>;
  }

  async #lerPonteiro(): Promise<Ponteiro | undefined> {
    return resposta(this.db.transaction('controle').objectStore('controle').get('ponteiro')) as Promise<Ponteiro | undefined>;
  }

  async #abrirVaga(vaga: Vaga, recuperado: boolean): Promise<Leitura> {
    const bruto = await this.#lerBruto(vaga);
    const estado = desempacotar(bruto, this.formato);
    if (bruto.versao === this.formato.versao) {
      this.#conhecidos[vaga] = estado.lotes;
      return { estado, recuperado, convertidoDe: null };
    }
    try {
      await this.guardarCopia(`antes-da-versao-${this.formato.versao}`, bruto);
    } catch (erro) {
      console.warn('Não deu para guardar a cópia de antes da conversão', erro);
    }
    return { estado, recuperado, convertidoDe: bruto.versao };
  }

  async #lerBruto(vaga: Vaga): Promise<ProgressoBruto> {
    const transacao = this.db.transaction(['capas', 'lotes']);
    const deposito = transacao.objectStore('lotes');
    const [capa, chaves, valores] = await Promise.all([
      resposta(transacao.objectStore('capas').get(vaga)) as Promise<CapaGuardada | undefined>,
      resposta(deposito.getAllKeys(todosDaVaga(vaga))) as Promise<unknown> as Promise<[Vaga, string][]>,
      resposta(deposito.getAll(todosDaVaga(vaga))) as Promise<unknown[]>,
    ]);
    if (!capa) throw new ErroDeProgresso('ilegivel', `Vaga ${vaga} vazia`);
    if (capa.quantosLotes !== chaves.length) {
      throw new ErroDeProgresso('ilegivel', `Vaga ${vaga} com ${chaves.length} lotes de ${capa.quantosLotes}`);
    }
    return {
      formato: 'herdeiros',
      versao: capa.versao,
      salvoEm: capa.salvoEm,
      cabecalho: capa.cabecalho,
      lotes: Object.fromEntries(chaves.map(([, chave], i) => [chave, valores[i]])),
    };
  }
}

function todosDaVaga(vaga: Vaga): IDBKeyRange {
  return IDBKeyRange.bound([vaga, ''], [vaga, '\uffff']);
}

function resposta<T>(pedido: IDBRequest<T>): Promise<T> {
  return new Promise((ok, falha) => {
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => falha(pedido.error);
  });
}

function fim(transacao: IDBTransaction): Promise<void> {
  return new Promise((ok, falha) => {
    transacao.oncomplete = () => ok();
    transacao.onabort = () => falha(transacao.error ?? new Error('Gravação desfeita'));
  });
}
