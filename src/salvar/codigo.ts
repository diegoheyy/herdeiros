import { ErroDeProgresso } from '../contratos';

/**
 * Progresso em texto, para copiar e colar: JSON compactado (gzip) e escrito só com letras, números,
 * "-" e "_". O "1" do começo é a versão deste empacotamento, não a do progresso.
 * O próprio gzip acusa código cortado ou trocado.
 */
const COMECO = 'HERDEIROS1.';

export async function paraCodigo(dados: unknown): Promise<string> {
  const texto = new Blob([JSON.stringify(dados)]);
  const bytes = await lerTudo(texto.stream().pipeThrough(new CompressionStream('gzip')));
  let binario = '';
  // Aos pedaços: passar a lista inteira de uma vez estoura o limite de argumentos.
  for (let i = 0; i < bytes.length; i += 8192) binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return COMECO + btoa(binario).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export async function deCodigo(codigo: string): Promise<unknown> {
  // Aplicativo de mensagem costuma quebrar o texto em linhas.
  const limpo = codigo.replace(/\s+/g, '');
  if (!limpo.startsWith(COMECO)) throw new ErroDeProgresso('codigoInvalido', 'Isto não é um código do jogo');
  try {
    const binario = atob(limpo.slice(COMECO.length).replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binario, (letra) => letra.charCodeAt(0));
    const aberto = await lerTudo(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
    return JSON.parse(new TextDecoder().decode(aberto));
  } catch (causa) {
    throw new ErroDeProgresso('codigoInvalido', 'O código está incompleto ou foi alterado', { cause: causa });
  }
}

async function lerTudo(corrente: ReadableStream<BufferSource>): Promise<Uint8Array> {
  return new Uint8Array(await new Response(corrente as ReadableStream<Uint8Array<ArrayBuffer>>).arrayBuffer());
}
