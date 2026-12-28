import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarJogo, type Acao, type Estado, type Jogo } from '../../src/contratos';
import { FORMATO_ATUAL, abrirProgresso, type OpcoesDoSalvamento } from '../../src/salvar';
import { Banco } from '../../src/salvar/banco';
import { desempacotar, type FormatoDeProgresso, type ProgressoBruto } from '../../src/salvar/formato';
import { fazendaInteira, COMECO, fazendaJogada, partida, regras } from './apoio';
import { FORMATO_V12_DE_MENTIRA } from './versao-de-mentira';

let nome: string;
let contador = 0;
beforeEach(() => {
  nome = `teste-${contador++}`;
});
afterEach(() => {
  vi.restoreAllMocks();
});

async function abrir(mais: Partial<OpcoesDoSalvamento> = {}) {
  const aberto = await abrirProgresso({ hora: () => COMECO, nomeDoBanco: nome, esperaMs: 5, ...mais });
  const jogo = criarJogo(regras, aberto.leitura?.estado ?? fazendaInteira());
  return { ...aberto, jogo, salvamento: aberto.ligar(jogo) };
}

function jogar(jogo: Jogo, acoes: Iterable<Acao>): void {
  for (const acao of acoes) jogo.executar(acao);
}

/** Mexe direto no banco, como um defeito faria. */
async function estragar(mexer: (loja: (nome: string) => IDBObjectStore, vaga: string) => void): Promise<void> {
  const db = await new Promise<IDBDatabase>((ok) => {
    const pedido = indexedDB.open(nome);
    pedido.onsuccess = () => ok(pedido.result);
  });
  const transacao = db.transaction(['controle', 'capas', 'lotes'], 'readwrite');
  const pronto = new Promise<void>((ok) => (transacao.oncomplete = () => ok()));
  const pedido = transacao.objectStore('controle').get('ponteiro');
  pedido.onsuccess = () => mexer((n) => transacao.objectStore(n), (pedido.result as { vaga: string }).vaga);
  await pronto;
  db.close();
}

describe('salvar sozinho', () => {
  it('fecha e abre sem perder nada', async () => {
    const permanencia = vi.fn(async () => true);
    const um = await abrir({ pedirPermanencia: permanencia });
    expect(um.leitura).toBeNull();
    jogar(um.jogo, partida(2000));
    expect(um.salvamento.situacao).toBe('pendente');
    await vi.waitFor(() => expect(um.salvamento.situacao).toBe('emDia'));
    jogar(um.jogo, partida(300, 2));
    await um.salvamento.salvarAgora();
    expect(permanencia).toHaveBeenCalledTimes(1);

    const dois = await abrir();
    expect(dois.leitura).toMatchObject({ recuperado: false, convertidoDe: null });
    expect(dois.jogo.estado).toEqual(um.jogo.estado);
  });

  it('escreve só os lotes que mudaram', async () => {
    const guardarLote = vi.fn(FORMATO_ATUAL.guardarLote);
    const banco = await Banco.abrir({ ...FORMATO_ATUAL, guardarLote }, nome);
    let estado: Estado = { ...fazendaInteira(), moedas: 1_000_000 };
    for (let x = 1; x <= 20; x++) {
      estado = regras.aplicar(estado, { tipo: 'comprarLote', em: COMECO, lote: { x, y: 0 } }).estado;
    }
    await banco.gravar(estado, COMECO); // vaga A, inteira
    await banco.gravar(estado, COMECO); // vaga B, inteira
    expect(guardarLote).toHaveBeenCalledTimes(42);
    guardarLote.mockClear();
    estado = regras.aplicar(estado, { tipo: 'limpar', em: COMECO, alvos: [{ x: 0, y: 0 }] }).estado;
    await banco.gravar(estado, COMECO);
    await banco.gravar(estado, COMECO);
    expect(guardarLote).toHaveBeenCalledTimes(2); // um em cada vaga
    banco.fechar();
    expect((await abrir()).jogo.estado).toEqual(estado);
  });

  it('gravação que falha no meio deixa a anterior inteira, e a próxima tenta de novo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let falhar = false;
    // Função não pode ser gravada: o banco recusa depois de já ter escrito parte dos lotes.
    const formato: FormatoDeProgresso = {
      ...FORMATO_ATUAL,
      guardarCabecalho: (estado) => (falhar ? () => {} : FORMATO_ATUAL.guardarCabecalho(estado)),
    };
    const { jogo, salvamento } = await abrir({ formato });
    jogar(jogo, partida(1000));
    await salvamento.salvarAgora();
    const bom = jogo.estado;

    falhar = true;
    jogar(jogo, partida(1000, 2));
    await salvamento.salvarAgora();
    expect(salvamento.situacao).toBe('falhou');
    expect((await abrir()).jogo.estado).toEqual(bom);

    falhar = false;
    await salvamento.salvarAgora();
    expect(salvamento.situacao).toBe('emDia');
    expect((await abrir()).jogo.estado).toEqual(jogo.estado);
  });

  it('com a última gravação estragada, abre a anterior e não grava por cima dela', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const banco = await Banco.abrir(FORMATO_ATUAL, nome);
    const anterior = fazendaJogada(500);
    await banco.gravar(anterior, COMECO);
    await banco.gravar(fazendaJogada(900), COMECO);
    banco.fechar();
    await estragar((loja, vaga) => loja('lotes').delete([vaga, '0,0']));

    const { leitura, jogo, salvamento } = await abrir();
    expect(leitura?.recuperado).toBe(true);
    expect(jogo.estado).toEqual(anterior);

    jogar(jogo, partida(10, 3));
    await salvamento.salvarAgora();
    await estragar((loja, vaga) => loja('capas').delete(vaga));
    expect((await abrir()).jogo.estado).toEqual(anterior);
  });

  it('a aba que ficou para trás para de salvar', async () => {
    const uma = await abrir();
    jogar(uma.jogo, partida(50));
    await uma.salvamento.salvarAgora();
    const outra = await abrir();
    jogar(outra.jogo, partida(50, 2));
    await outra.salvamento.salvarAgora();

    jogar(uma.jogo, partida(50, 3));
    await uma.salvamento.salvarAgora();
    expect(uma.salvamento.situacao).toBe('outraAba');
    expect((await abrir()).jogo.estado).toEqual(outra.jogo.estado);
  });
});

describe('versões', () => {
  it('fazenda da versão 1 no aparelho abre inteira, é gravada na de hoje e guarda a cópia de antes', async () => {
    const antigo = JSON.parse(readFileSync('testes/progressos/v1-exemplo.json', 'utf8')) as ProgressoBruto;
    // Grava do jeito que a versão 1 gravava: o cabeçalho e os lotes crus.
    const v1: FormatoDeProgresso = {
      ...FORMATO_ATUAL,
      versao: 1,
      guardarCabecalho: () => antigo.cabecalho,
      guardarLote: (lote) => antigo.lotes[`${lote.x},${lote.y}`],
    };
    const esperado = desempacotar(antigo, FORMATO_ATUAL);
    const banco = await Banco.abrir(v1, nome);
    await banco.gravar(esperado, COMECO);
    banco.fechar();

    const { leitura, jogo, salvamento } = await abrir();
    expect(leitura?.convertidoDe).toBe(1);
    expect(jogo.estado).toEqual(esperado);
    await salvamento.salvarAgora();
    const deNovo = await abrir();
    expect(deNovo.leitura?.convertidoDe).toBeNull();
    expect(deNovo.jogo.estado).toEqual(esperado);
    const depois = await Banco.abrir(FORMATO_ATUAL, nome);
    expect(await depois.lerCopia('antes-da-versao-11')).toMatchObject({ versao: 1, cabecalho: antigo.cabecalho });
  });

  it('versão de hoje no aparelho abre na versão 12 de mentira, com cópia do original', async () => {
    const naHoje = await abrir();
    jogar(naHoje.jogo, partida(2000));
    await naHoje.salvamento.salvarAgora();

    const naV12 = await abrir({ formato: FORMATO_V12_DE_MENTIRA });
    expect(naV12.leitura?.convertidoDe).toBe(FORMATO_ATUAL.versao);
    expect(naV12.jogo.estado).toEqual(naHoje.jogo.estado);
    await naV12.salvamento.salvarAgora();

    const deNovo = await abrir({ formato: FORMATO_V12_DE_MENTIRA });
    expect(deNovo.leitura?.convertidoDe).toBeNull();
    expect(deNovo.jogo.estado).toEqual(naHoje.jogo.estado);
    const banco = await Banco.abrir(FORMATO_V12_DE_MENTIRA, nome);
    expect(await banco.lerCopia('antes-da-versao-12')).toMatchObject({ versao: FORMATO_ATUAL.versao });
  });

  it('jogo antigo não abre nem apaga progresso de versão mais nova', async () => {
    const nova = await abrir({ formato: FORMATO_V12_DE_MENTIRA });
    jogar(nova.jogo, partida(100));
    await nova.salvamento.salvarAgora();

    const velha = await abrir();
    expect(velha.erro?.motivo).toBe('versaoMaisNova');
    expect(velha.salvamento.situacao).toBe('desligado');
    jogar(velha.jogo, partida(100, 2));
    await velha.salvamento.salvarAgora();
    expect((await abrir({ formato: FORMATO_V12_DE_MENTIRA })).jogo.estado).toEqual(nova.jogo.estado);
  });
});

describe('exportar e importar', () => {
  it('leva a fazenda para outro aparelho e guarda a que estava lá', async () => {
    const origem = await abrir();
    jogar(origem.jogo, partida(1500));
    const codigo = await origem.salvamento.exportar();

    nome += '-outro-aparelho';
    const destino = await abrir();
    jogar(destino.jogo, partida(100, 5));
    await destino.salvamento.importar(codigo);
    // O jogo que ainda está na tela não pode gravar por cima do importado.
    jogar(destino.jogo, partida(20, 6));
    await destino.salvamento.salvarAgora();

    expect((await abrir()).jogo.estado).toEqual(origem.jogo.estado);
    const banco = await Banco.abrir(FORMATO_ATUAL, nome);
    expect(await banco.lerCopia('antes-de-importar')).toMatchObject({ versao: FORMATO_ATUAL.versao });
  });

  it('código ruim não muda nada, e o jogo continua salvando', async () => {
    const { jogo, salvamento } = await abrir();
    jogar(jogo, partida(100));
    await expect(salvamento.importar('HERDEIROS1.abc')).rejects.toMatchObject({ motivo: 'codigoInvalido' });
    await salvamento.salvarAgora();
    expect(salvamento.situacao).toBe('emDia');
    expect((await abrir()).jogo.estado).toEqual(jogo.estado);
  });

  it('recomeçar troca pela fazenda nova, guarda a de antes e não salva mais nada por cima', async () => {
    const { jogo, salvamento } = await abrir();
    jogar(jogo, partida(200));
    const nova = regras.estadoInicial(99, COMECO);
    await salvamento.recomecar(nova);
    jogar(jogo, partida(20, 2));
    await salvamento.salvarAgora();
    expect(salvamento.situacao).toBe('desligado');
    expect((await abrir()).jogo.estado).toEqual(nova);
    const banco = await Banco.abrir(FORMATO_ATUAL, nome);
    expect(await banco.lerCopia('antes-de-importar')).toMatchObject({ versao: FORMATO_ATUAL.versao });
  });

  it('importar conserta um aparelho com progresso ilegível', async () => {
    const codigo = await (await abrir()).salvamento.exportar();
    const { jogo, salvamento } = await abrir();
    jogar(jogo, partida(10));
    await salvamento.salvarAgora();
    await estragar((loja, vaga) => loja('capas').put({ versao: FORMATO_ATUAL.versao, quantosLotes: 1, cabecalho: null }, vaga));

    const ruim = await abrir();
    expect(ruim.erro?.motivo).toBe('ilegivel');
    await ruim.salvamento.importar(codigo);
    expect((await abrir()).leitura?.estado.semente).toBe(1);
  });
});
