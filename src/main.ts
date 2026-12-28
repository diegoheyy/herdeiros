import { criarJogo, tempoDeJogo, type EnderecoLote, type MotivoDoErroDeProgresso } from './contratos';
import { ligarMedidor } from './medidor';
import { criarMundo } from './mundo';
import { baixarIndice } from './mundo/figuras';
import { gerarLote } from './mundo/gerador';
import { criarRegras } from './regras';
import { abrirProgresso } from './salvar';
import { ligarSom } from './som';
import { criarTela } from './tela';

/**
 * Liga as partes: regras, progresso guardado, mapa, tela e som.
 *
 * No endereço: `?fps` mostra o medidor, `?lote=1000000,-3` abre nesse lote, e `?teste` deixa o jogo
 * ao alcance dos testes de tela, em `window.herdeiros`.
 */
const AVISOS: Partial<Record<MotivoDoErroDeProgresso, string>> = {
  versaoMaisNova: 'Há uma versão nova do jogo. Recarregue a página para abrir a sua fazenda.',
  ilegivel: 'Não deu para abrir a sua fazenda. Ela continua guardada, e esta não será salva.',
  semLugar: 'Este navegador não deixa salvar. A fazenda se perde ao fechar.',
};

/** Com muita gente as tarefas terminam coladas: juntá-las poupa o aparelho. */
const TURNO_MS = 500;

async function iniciar(): Promise<void> {
  const raiz = document.getElementById('jogo')!;
  const endereco = new URLSearchParams(location.search);
  const hora = () => Date.now();

  let lotesDesenhados = () => 0;
  let nivel = () => 0;
  if (endereco.has('fps')) {
    ligarMedidor(document.body, () => `lotes ${lotesDesenhados()} · nível ${nivel()} · versão ${__VERSAO__}`);
  }

  const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
  const figuras = baixarIndice(); // já vai baixando, enquanto o progresso abre
  const progresso = await abrirProgresso({
    hora,
    pedirPermanencia: async () => navigator.storage?.persist?.(),
  });
  const jogo = criarJogo(regras, progresso.leitura?.estado ?? regras.estadoInicial(semente(), hora()));
  const salvamento = progresso.ligar(jogo);

  const mundo = await criarMundo({ raiz, jogo, regras, figuras: await figuras, hora });
  lotesDesenhados = () => mundo.lotesDesenhados;
  nivel = () => mundo.resolucao;
  const tela = criarTela({ raiz, jogo, regras, mundo, salvamento, hora });
  ligarSom({ jogo });

  const pedido = lotePedido(endereco.get('lote'));
  if (pedido) mundo.irPara(pedido);

  const aviso = progresso.erro && AVISOS[progresso.erro.motivo];
  if (aviso) {
    console.warn(progresso.erro);
    tela.avisar(aviso);
  } else if (mundo.semArte) {
    tela.avisar('Os desenhos não baixaram inteiros. Dá para jogar; recarregue quando a internet voltar.');
  }

  const passarTempo = () => jogo.executar({ tipo: 'passarTempo', em: hora() });
  // A moeda da venda entra quando a caminhonete volta, mesmo sem o jogador tocar em nada.
  let volta: ReturnType<typeof setTimeout> | undefined;
  const esperarAVolta = () => {
    clearTimeout(volta);
    const em = regras.viagemVoltaEm(jogo.estado);
    if (em !== null && jogo.estado.relogio.pausadoEm === undefined) volta = setTimeout(passarTempo, Math.max(100, em - tempoDeJogo(jogo.estado.relogio, hora()) + 50));
  };
  jogo.aoMudar(esperarAVolta);
  // Os ajudantes trabalham sem o jogador: o tempo anda quando a próxima tarefa termina.
  let turno: ReturnType<typeof setTimeout> | undefined;
  const esperarOTurno = () => {
    clearTimeout(turno);
    const ajudantes = jogo.estado.gente?.ajudantes;
    const fornada = Math.min(Infinity, ...(jogo.estado.industria?.fabricas ?? []).flatMap((f) => (f.fornada && !f.fornada.pronta ? [f.fornada.terminaEm] : [])));
    if ((!ajudantes?.length && fornada === Infinity) || document.visibilityState === 'hidden' || jogo.estado.relogio.pausadoEm !== undefined) return;
    const em = (ajudantes ?? []).reduce((menor, a) => Math.min(menor, a.terminaEm), fornada);
    turno = setTimeout(passarTempo, Math.max(TURNO_MS, em - tempoDeJogo(jogo.estado.relogio, hora()) + 50));
  };
  jogo.aoMudar(esperarOTurno);
  passarTempo();
  esperarAVolta();
  esperarOTurno();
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
