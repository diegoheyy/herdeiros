import {
  ErroDeProgresso,
  type HoraDoAparelho,
  type Regras,
  type Salvamento,
} from '../contratos';
import { preferenciaDoSom, tocarSom } from '../som';
import { el } from './elementos';
import { icone, type NomeDoIcone } from './icones';
import { guardar, lembrar } from './memoria';
import { ERROS_AO_TRAZER, SITUACOES } from './textos';

/** MENU: som, cópia da fazenda, começar de novo, instalar. Um cartão só, que troca de página. */
export interface Menu {
  readonly aberto: boolean;
  abrir(): void;
  fechar(): void;
  /** Põe "Atualizar" no alto do menu. */
  haVersaoNova(): void;
  destruir(): void;
}

export interface OpcoesDoMenu {
  readonly camada: HTMLElement;
  readonly regras: Regras;
  readonly salvamento: Salvamento;
  readonly hora: () => HoraDoAparelho;
  aoAtualizar(): void;
  /** Mostra o mini tutorial de novo. */
  aoRever(): void;
  licoes(): readonly { readonly id: string; readonly nome: string; readonly icone: NomeDoIcone; readonly vista: boolean }[];
  aoVerLicao(id: string): void;
  /** A fazenda guardada mudou: o jogo precisa recarregar. */
  aoTrocarFazenda(nova: boolean): void;
}

/** O Chrome oferece instalar por um evento, que ainda não está nos tipos do TypeScript. */
interface PedidoDeInstalar extends Event {
  prompt(): Promise<unknown>;
}

export function criarMenu(o: OpcoesDoMenu): Menu {
  const pagina = el('div', { class: 'pagina' });
  const dialogo = el('dialog', { class: 'menu papel', id: 'menu', 'aria-label': 'Menu' }, pagina);
  o.camada.append(dialogo);

  let versaoNova = false;
  let instalar: PedidoDeInstalar | null = null;
  const aoOferecerInstalar = (evento: Event) => {
    evento.preventDefault(); // senão o navegador mostra a oferta dele por cima do jogo
    instalar = evento as PedidoDeInstalar;
  };
  window.addEventListener('beforeinstallprompt', aoOferecerInstalar);

  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) dialogo.close(); // tocou fora do cartão
  });

  const fechar = () => dialogo.close();

  function mostrar(titulo: string, voltar: (() => void) | null, ...conteudo: (HTMLElement | null)[]): void {
    pagina.replaceChildren(
      el(
        'header',
        {},
        voltar && el('button', { type: 'button', class: 'fechar', 'aria-label': 'Voltar', aoClicar: voltar }, icone('voltar')),
        el('h2', { tabindex: '-1' }, titulo),
        el('button', { type: 'button', class: 'fechar', 'aria-label': 'Fechar', aoClicar: fechar }, icone('fechar')),
      ),
      ...conteudo.filter((c) => c !== null),
    );
    pagina.classList.toggle('itens', voltar === null); // deitado, a página de itens usa duas colunas
    dialogo.scrollTop = 0;
    pagina.querySelector('h2')!.focus();
  }

  const item = (desenho: NomeDoIcone, nome: string, explica: string, aoClicar: () => void, id?: string) =>
    el('button', { type: 'button', class: 'item', id, aoClicar }, icone(desenho), el('span', { class: 'ganho' }, el('strong', {}, nome), el('span', {}, explica)));

  function inicio(): void {
    const som = preferenciaDoSom.ligado;
    const botaoDoSom = el(
      'button',
      { type: 'button', class: 'item', id: 'som', role: 'switch', 'aria-checked': String(som), 'aria-label': 'Som', aoClicar: () => {
        preferenciaDoSom.mudar(!preferenciaDoSom.ligado);
        tocarSom('botao');
        inicio();
        document.getElementById('som')?.focus();
      } },
      icone(som ? 'som' : 'mudo'),
      el('span', { class: 'ganho' }, el('strong', {}, 'Som'), el('span', {}, som ? 'Ligado' : 'Desligado')),
      el('span', { class: 'chave' }),
    );
    mostrar(
      'Herdeiros',
      null,
      versaoNova ? el('button', { type: 'button', class: 'forte', aoClicar: o.aoAtualizar }, 'Atualizar para a versão nova') : null,
      botaoDoSom,
      item('guardar', 'Guardar uma cópia', 'Um código com a fazenda toda', () => void copia(), 'guardar-copia'),
      item('trazer', 'Trazer uma cópia', 'De outro aparelho ou antiga', () => trazer(), 'trazer-copia'),
      itemDeTelaCheia(),
      jaInstalado() ? null : item('instalar', 'Pôr na tela inicial', 'Abre como aplicativo', () => void comoInstalar(), 'instalar'),
      item('livre', 'Como se joga', 'Rever os primeiros passos', o.aoRever, 'rever'),
      o.licoes().length ? item('semente', 'Lições', 'Passo a passo de cada parte do jogo', () => licoes(), 'licoes') : null,
      item('recomecar', 'Começar de novo', 'Outra fazenda, do zero', () => recomecar(), 'recomecar'),
      el('p', { class: 'rodape' }, `${SITUACOES[o.salvamento.situacao]} · versão ${__VERSAO__}`),
    );
  }

  function licoes(): void {
    mostrar(
      'Lições',
      inicio,
      ...o.licoes().map((l) =>
        item(l.icone, l.nome, l.vista ? 'Ver de novo' : 'Ainda não vista', () => {
          fechar();
          o.aoVerLicao(l.id);
        }, `licao-${l.id}`),
      ),
    );
  }

  /** Quem não tem tela cheia (o navegador diz) aprende a pôr na tela inicial, que abre sem as barras. */
  function itemDeTelaCheia(): HTMLElement | null {
    if (!document.fullscreenEnabled) {
      return jaInstalado() ? null : item('cheia', 'Tela cheia', 'Neste navegador, pela tela inicial', () => void comoInstalar(), 'tela-cheia');
    }
    const cheia = document.fullscreenElement !== null;
    return item('cheia', cheia ? 'Sair da tela cheia' : 'Tela cheia', cheia ? 'Voltar a ver as barras' : 'O jogo sem as barras do navegador', () => {
      guardar('telaCheia', cheia ? null : 'sim');
      fechar();
      if (cheia) void document.exitFullscreen().catch(() => {});
      else entrarEmTelaCheia();
    }, 'tela-cheia');
  }

  // O navegador só deixa entrar depois de um toque: quem escolheu tela cheia volta a ela no primeiro.
  const aoPrimeiroToque = () => {
    if (lembrar('telaCheia') && document.fullscreenEnabled && !document.fullscreenElement) entrarEmTelaCheia();
  };
  window.addEventListener('pointerup', aoPrimeiroToque, { capture: true, once: true });

  async function copia(): Promise<void> {
    let codigo: string;
    try {
      codigo = await o.salvamento.exportar();
    } catch (erro) {
      console.error(erro);
      mostrar('Guardar uma cópia', inicio, el('p', { role: 'alert' }, 'Não deu para fazer a cópia neste navegador.'));
      return;
    }
    const caixa = el('textarea', { readonly: true, rows: 4, 'aria-label': 'Código da fazenda', spellcheck: 'false' });
    caixa.value = codigo;
    const copiar = el('button', { type: 'button', class: 'forte', aoClicar: () => void aoCopiar() }, 'Copiar o código');
    async function aoCopiar(): Promise<void> {
      try {
        await navigator.clipboard.writeText(codigo);
        copiar.textContent = 'Copiado!';
      } catch {
        // Sem permissão para copiar: deixa tudo marcado, para o jogador copiar pelo próprio aparelho.
        caixa.focus();
        caixa.select();
        copiar.textContent = 'Marcado: agora copie';
      }
    }
    mostrar(
      'Guardar uma cópia',
      inicio,
      el('p', {}, 'Copie o código e mande para você mesmo. Com ele, a fazenda volta em qualquer aparelho.'),
      caixa,
      copiar,
    );
  }

  function trazer(): void {
    const caixa = el('textarea', { rows: 4, 'aria-label': 'Cole o código aqui', placeholder: 'Cole o código aqui', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
    const erro = el('p', { class: 'erro', role: 'alert' });
    const botao = el('button', { type: 'button', class: 'perigo', aoClicar: () => void aoTrazer() }, 'Trocar a minha fazenda');
    async function aoTrazer(): Promise<void> {
      if (!caixa.value.trim()) {
        erro.textContent = 'Cole o código primeiro.';
        return;
      }
      await trocar(() => o.salvamento.importar(caixa.value), false, botao, erro);
    }
    mostrar(
      'Trazer uma cópia',
      inicio,
      el('p', { class: 'aviso' }, 'A fazenda de agora sai e entra a do código. Se quiser guardar a de agora, faça uma cópia antes.'),
      caixa,
      erro,
      botao,
    );
  }

  function recomecar(): void {
    mostrar(
      'Começar de novo',
      inicio,
      el('p', { class: 'aviso' }, 'Você perde esta fazenda: moedas, lotes e melhorias. Outra começa do zero.'),
      el('button', { type: 'button', class: 'forte', aoClicar: () => void copia() }, 'Guardar uma cópia antes'),
      el('button', { type: 'button', class: 'perigo', id: 'recomecar-1', aoClicar: confirmar }, 'Quero começar de novo'),
    );
    function confirmar(): void {
      const erro = el('p', { class: 'erro', role: 'alert' });
      const sim = el('button', { type: 'button', class: 'perigo', id: 'recomecar-2', aoClicar: () => void apagar() }, 'Sim, apagar e recomeçar');
      async function apagar(): Promise<void> {
        const nova = o.regras.estadoInicial(crypto.getRandomValues(new Uint32Array(1))[0]!, o.hora());
        await trocar(() => o.salvamento.recomecar(nova), true, sim, erro);
      }
      // O "não" fica onde estava o "quero": dois toques no mesmo lugar não apagam nada.
      mostrar(
        'Tem certeza?',
        recomecar,
        el('p', { class: 'aviso' }, 'É a última pergunta. Depois do sim, esta fazenda acaba.'),
        sim,
        erro,
        el('button', { type: 'button', class: 'forte', aoClicar: fechar }, 'Não, continuar nesta'),
      );
    }
  }

  async function trocar(como: () => Promise<void>, nova: boolean, botao: HTMLButtonElement, erro: HTMLElement): Promise<void> {
    botao.disabled = true;
    erro.textContent = '';
    try {
      await como();
      o.aoTrocarFazenda(nova);
    } catch (causa) {
      botao.disabled = false;
      erro.textContent = causa instanceof ErroDeProgresso ? ERROS_AO_TRAZER[causa.motivo] : 'Não deu para trocar. A sua fazenda continua aqui.';
    }
  }

  async function comoInstalar(): Promise<void> {
    if (instalar) {
      const pedido = instalar;
      instalar = null; // só vale uma vez
      fechar();
      await pedido.prompt();
      return;
    }
    const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    mostrar(
      'Pôr na tela inicial',
      inicio,
      el('p', {}, iphone ? 'No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".' : 'No menu do navegador, toque em "Instalar" ou "Adicionar à tela inicial".'),
    );
  }

  return {
    get aberto() {
      return dialogo.open;
    },
    abrir() {
      inicio();
      dialogo.showModal();
    },
    fechar,
    haVersaoNova() {
      versaoNova = true;
    },
    destruir() {
      window.removeEventListener('beforeinstallprompt', aoOferecerInstalar);
      window.removeEventListener('pointerup', aoPrimeiroToque, { capture: true });
      dialogo.remove();
    },
  };
}

function entrarEmTelaCheia(): void {
  // Recusado, o jogo continua como está.
  void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}

function jaInstalado(): boolean {
  return matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}
