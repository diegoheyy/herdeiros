import {
  quadradoNoLote,
  tempoDeJogo,
  type Acao,
  type CriarTela,
  type EnderecoQuadrado,
  type MotivoDaRecusa,
  type SituacaoDoSalvamento,
} from '../contratos';

/**
 * PROVISÓRIO, até `src/tela/`. Uma barra com moedas e cesto, e um recado. Tocar num quadrado seu
 * faz o próximo passo dele: limpar, preparar, plantar alface, colher.
 */
const RECUSAS: Record<MotivoDaRecusa, string> = {
  faltaDinheiro: 'Faltam moedas',
  cestoCheio: 'O cesto está cheio',
  cestoVazio: 'O cesto está vazio',
  loteNaoVizinho: 'Este lote não encosta no seu',
  loteJaComprado: 'Este lote já é seu',
  loteDeOutro: 'Este lote ainda não é seu',
  melhoriaNoMaximo: 'Já está no máximo',
};

const SITUACOES: Partial<Record<SituacaoDoSalvamento, string>> = {
  falhou: 'Não deu para salvar. Tentando de novo.',
  outraAba: 'O jogo está aberto em outra aba. Recarregue para continuar aqui.',
  desligado: 'O progresso não está sendo salvo.',
};

export const criarTelaProvisoria: CriarTela = ({ raiz, jogo, regras, mundo, salvamento, hora }) => {
  const camada = document.createElement('div');
  camada.style.cssText =
    'position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:8px;' +
    'padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))';

  const recado = document.createElement('div');
  recado.id = 'recado';
  recado.setAttribute('role', 'status');
  recado.style.cssText = 'padding:8px 14px;border-radius:12px;background:#fff6e3;text-align:center';

  const barra = document.createElement('div');
  barra.id = 'barra';
  barra.style.cssText =
    'display:flex;align-items:center;gap:14px;padding:6px 6px 6px 16px;border-radius:16px;background:#fff6e3;border:2px solid #3b2a20';
  const numeros = document.createElement('span');
  numeros.id = 'numeros';
  const vender = document.createElement('button');
  vender.type = 'button';
  vender.textContent = 'Vender';
  vender.style.cssText =
    'pointer-events:auto;min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#3b2a20;color:#fff6e3;font:inherit;touch-action:manipulation';
  vender.addEventListener('click', () => executar({ tipo: 'vender', em: hora() }));
  barra.append(numeros, vender);
  camada.append(recado, barra);
  raiz.append(camada);

  let sumir: ReturnType<typeof setTimeout> | undefined;
  function avisar(texto: string): void {
    recado.textContent = texto;
    recado.hidden = false;
    clearTimeout(sumir);
    sumir = setTimeout(() => (recado.hidden = true), 5000);
  }

  function mostrar(): void {
    const { moedas, cesto } = jogo.estado;
    const noCesto = Object.values(cesto).reduce((soma, n) => soma + n, 0);
    numeros.textContent = `${moedas} moedas · cesto ${noCesto}/${regras.tamanhoDoCesto(jogo.estado)}`;
  }

  function executar(acao: Acao): void {
    for (const evento of jogo.executar(acao)) {
      if (evento.tipo === 'recusou') avisar(RECUSAS[evento.motivo]);
      if (evento.tipo === 'vizinhaAjudou') avisar('A vizinha trouxe sementes de alface');
    }
  }

  function proximoPasso(alvo: EnderecoQuadrado, lote: { x: number; y: number }): Acao | null {
    const em = hora();
    const quadrado = quadradoNoLote(regras.lote(jogo.estado, lote), alvo);
    const alvos = [alvo];
    if (quadrado.chao === 'mato' || quadrado.tralha) return { tipo: 'limpar', em, alvos };
    if (quadrado.chao === 'limpo') return { tipo: 'preparar', em, alvos };
    if (!quadrado.planta) return { tipo: 'plantar', em, alvos, cultura: 'alface' };
    const pronta = regras.faseDaPlanta(quadrado.planta, tempoDeJogo(jogo.estado.relogio, em)) === 3;
    return pronta ? { tipo: 'colher', em, alvos } : null;
  }

  const cancelar = [
    jogo.aoMudar(mostrar),
    mundo.aoTocar(({ quadrado, lote }) => {
      const acao = proximoPasso(quadrado, lote);
      if (acao) executar(acao);
      else avisar('Ainda está crescendo');
    }),
    salvamento.aoMudarSituacao((situacao) => {
      const texto = SITUACOES[situacao];
      if (texto) avisar(texto);
    }),
  ];
  mostrar();
  avisar('Tela provisória: arraste, aproxime e toque num quadrado');

  return {
    avisar,
    destruir() {
      for (const parar of cancelar) parar();
      clearTimeout(sumir);
      camada.remove();
    },
  };
};
