import { criarJogo, type EnderecoLote, type MotivoDoErroDeProgresso } from './contratos';
import { ligarMedidor } from './medidor';
import { gerarLoteProvisorio } from './provisorio/gerador';
import { criarMundoProvisorio } from './provisorio/mundo';
import { criarRegrasProvisorias } from './provisorio/regras';
import { criarTelaProvisoria } from './provisorio/tela';
import { abrirProgresso } from './salvar';
import { ligarSom } from './som';
import { criarTela } from './tela';

/**
 * Liga as partes. As que vêm de `provisorio/` serão trocadas pelas de verdade na Junção.
 *
 * No endereço: `?fps` mostra o medidor, `?lote=1000000,-3` abre nesse lote, e `?teste` deixa o jogo
 * ao alcance dos testes de tela, em `window.herdeiros`.
 */
const AVISOS: Partial<Record<MotivoDoErroDeProgresso, string>> = {
  versaoMaisNova: 'Há uma versão nova do jogo. Recarregue a página para abrir a sua fazenda.',
  ilegivel: 'Não deu para abrir a sua fazenda. Ela continua guardada, e esta não será salva.',
  semLugar: 'Este navegador não deixa salvar. A fazenda se perde ao fechar.',
};

async function iniciar(): Promise<void> {
  const raiz = document.getElementById('jogo')!;
  const endereco = new URLSearchParams(location.search);
  const hora = () => Date.now();

  let lotesDesenhados = () => 0;
  if (endereco.has('fps')) {
    ligarMedidor(document.body, () => `lotes ${lotesDesenhados()} · versão ${__VERSAO__}`);
  }

  const regras = criarRegrasProvisorias({ gerarLote: gerarLoteProvisorio });
  const progresso = await abrirProgresso({
    hora,
    pedirPermanencia: async () => navigator.storage?.persist?.(),
  });
  const jogo = criarJogo(regras, progresso.leitura?.estado ?? regras.estadoInicial(semente(), hora()));
  const salvamento = progresso.ligar(jogo);

  // Imagens da folha entram aqui quando a Arte do MVP entregar `public/figuras/indice.json`.
  const mundo = await criarMundoProvisorio({ raiz, jogo, regras, figuras: null, hora });
  lotesDesenhados = () => mundo.lotesDesenhados;
  // `?tela` liga a tela definitiva. Na Junção ela fica sempre ligada, e a provisória sai.
  const tela = (endereco.has('tela') ? criarTela : criarTelaProvisoria)({ raiz, jogo, regras, mundo, salvamento, hora });
  ligarSom({ jogo });

  const pedido = lotePedido(endereco.get('lote'));
  if (pedido) mundo.irPara(pedido);

  const aviso = progresso.erro && AVISOS[progresso.erro.motivo];
  if (aviso) {
    console.warn(progresso.erro);
    tela.avisar(aviso);
  }

  const passarTempo = () => jogo.executar({ tipo: 'passarTempo', em: hora() });
  passarTempo();
  document.addEventListener('visibilitychange', () => {
    // No celular, sair do jogo costuma ser só isto: não há aviso de fechamento.
    if (document.visibilityState === 'hidden') void salvamento.salvarAgora();
    else passarTempo();
  });
  window.addEventListener('pagehide', () => void salvamento.salvarAgora());

  if (endereco.has('teste')) Object.assign(window, { herdeiros: { jogo, regras, mundo, salvamento } });
}

function semente(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}

function lotePedido(texto: string | null): EnderecoLote | null {
  const partes = /^(-?\d{1,14}),(-?\d{1,14})$/.exec(texto ?? '');
  return partes && { x: Number(partes[1]), y: Number(partes[2]) };
}

iniciar().catch((erro: unknown) => {
  console.error(erro);
  document.body.textContent = 'O jogo não abriu neste aparelho. Recarregue a página ou tente outro navegador.';
});
