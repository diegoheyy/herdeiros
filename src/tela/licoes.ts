import { HORTAS_PARA_A_ROTACAO, LOTES_PARA_A_AGUA, LOTES_PARA_A_ESTRADA } from '../dados';
import type { Estado, Evento, Ponto, TipoDeSetor } from '../contratos';
import type { Aba, Assunto } from './compras';
import type { PedidoDeDesenho } from './campo';
import { situacao } from './natureza';
import { jaAdiantada, type OpcoesDaApresentacao } from './apresentar';
import { el, escrever } from './elementos';
import { icone, type NomeDoIcone } from './icones';
import { guardar, lembrar } from './memoria';

/**
 * AS LIÇÕES: cada novidade grande vem com um tutorial curto. O jogo oferece uma de cada vez ("Ver como faz" ou
 * "Depois"), a mãozinha mostra o botão de cada passo, e o passo anda quando o jogador faz de verdade. Todas ficam
 * no menu, em "Lições", para ver de novo.
 *
 * O passo não se guarda: é o ÚLTIMO da lista que já vale agora. Fechou o painel no meio? A lição volta para o passo
 * que abre ele de novo, e ninguém fica preso.
 */
export type IdLicao = 'pausa' | 'areas' | 'equipe' | 'ajudantes' | 'estrada' | 'trator' | 'pomar' | 'carreta' | 'fabrica' | 'marca' | 'agua' | 'rotacao' | 'metas';

export interface OpcoesDasLicoes extends Pick<OpcoesDaApresentacao, 'raiz' | 'jogo' | 'regras' | 'mundo' | 'camada' | 'hora'> {
  assunto(): Assunto | null;
  /** O que se desenha no mapa agora, e se já há algo marcado. */
  desenhando(): { readonly pedido: PedidoDeDesenho; readonly marcado: boolean } | null;
  /** Pondo fábrica ou lugar de bicho no mapa. */
  colocando(): boolean;
  /** Menu, tutorial do começo, resumo: a lição espera. */
  ocupada(): boolean;
  /** Tira da frente painéis e desenhos, para começar do primeiro passo. */
  limpar(): void;
}

interface Passo {
  quando(): boolean;
  readonly texto: string;
  alvo?(): Ponto | null;
}

interface Licao {
  readonly id: IdLicao;
  readonly nome: string;
  readonly icone: NomeDoIcone;
  /** O convite, em uma frase. */
  readonly convite: string;
  /** Já se pode fazer o que ela ensina. */
  cabe(e: Estado): boolean;
  /** Vale oferecer: cabe, e ele ainda não fez isso nesta fazenda. */
  oferece(e: Estado): boolean;
  readonly passos: readonly Passo[];
  feita(eventos: readonly Evento[]): boolean;
  /** O que fica para depois do último passo. */
  readonly fim: string;
}

/** Uma oferta por vez, com folga entre elas. */
const ENTRE_OFERTAS_MS = 90_000;
const CICLO_MS = 1600;

export function criarLicoes(o: OpcoesDasLicoes) {
  const vistas = new Set((lembrar('licoes') ?? '').split(',').filter(Boolean));

  // ---------------------------------------------------------------- onde está cada coisa
  const achar = (seletor: string): HTMLElement | null => {
    const e = o.camada.querySelector<HTMLElement>(seletor);
    return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' ? e : null;
  };
  const em = (seletor: string) => (): Ponto | null => {
    const e = achar(seletor);
    if (!e) return null;
    const [a, b] = [e.getBoundingClientRect(), o.raiz.getBoundingClientRect()];
    // Mais abaixo na lista do painel: a mãozinha encosta na beira da lista, e se vê para que lado rolar.
    const lista = e.closest('.rolagem')?.getBoundingClientRect();
    const y = a.y + a.height / 2;
    return { x: a.x + a.width / 2 - b.x, y: (lista ? Math.min(lista.bottom - 12, Math.max(lista.top + 8, y)) : y) - b.y };
  };
  const pausado = () => o.jogo.estado.relogio.pausadoEm !== undefined;
  const assunto = (tipo: Assunto['tipo']) => () => o.assunto()?.tipo === tipo;
  const aba = (qual: Aba | 'tudo') => () => o.camada.querySelector<HTMLElement>('#painel')?.dataset['aba'] === qual;
  const desenha = (qual: PedidoDeDesenho['o'], tipo?: TipoDeSetor) => () => {
    const d = o.desenhando();
    return d?.pedido.o === qual && (!tipo || (d.pedido.o === 'setor' && d.pedido.tipo === tipo));
  };

  const pausar: Passo = { quando: () => true, texto: 'Toque em Pausar: o tempo para e você organiza com calma.', alvo: em('#pausar') };
  const abrirLoja: Passo = { quando: () => true, texto: 'Toque em Loja.', alvo: em('#melhorar') };
  const naLoja = (qual: Aba, nome: string): Passo => ({ quando: assunto('melhorias'), texto: `Toque em ${nome}.`, alvo: em(`#painel [data-aba="${qual}"]`) });
  /** Dentro do assunto; a Loja pequena mostra tudo junto. */
  const noAssunto = (qual: Aba) => () => assunto('melhorias')() && (aba(qual)() || aba('tudo')());
  const comprou = (veiculo: 'trator' | 'carreta') => (ev: readonly Evento[]) => ev.some((x) => x.tipo === 'comprouVeiculo' && x.veiculo === veiculo);
  const campoDe = (e: Estado) => (e.campo ? o.regras.situacaoDoCampo(e) : null);
  const livre = (e: Estado) => e.moedas - o.regras.reservado(e);

  const daAgua = (e: Estado) => situacao(o.regras, e, o.hora);
  const temPoco = (e: Estado) => Boolean(e.natureza?.obras.some((x) => x.tipo === 'poco'));
  // A conta barata primeiro: isto roda a cada meio segundo enquanto a lição não é vista.
  const rotacaoSolta = (e: Estado) => (e.campo?.setores.filter((s) => s.tipo === 'horta').length ?? 0) >= HORTAS_PARA_A_ROTACAO && !e.campo?.setores.some((s) => s.rotacao) && Boolean(daAgua(e)?.mapas.includes('solo'));

  const LICOES: readonly Licao[] = [
    {
      id: 'pausa',
      nome: 'Pausar e organizar',
      icone: 'pausa',
      convite: 'Agora a pausa serve para organizar a fazenda com o tempo parado.',
      cabe: jaAdiantada,
      oferece: jaAdiantada,
      passos: [
        pausar,
        { quando: pausado, texto: 'Tempo parado: nada estraga. Áreas, Estrada e Ajudantes ficam aqui embaixo. Quando terminar, toque em Continuar.', alvo: em('#continuar') },
      ],
      feita: () => fezPausa && !pausado(),
      fim: 'É isso. Pause sempre que quiser arrumar alguma coisa.',
    },
    {
      id: 'areas',
      nome: 'Áreas da fazenda',
      icone: 'setor',
      convite: 'Sua horta é dividida em áreas. Cada uma planta uma coisa e tem a sua equipe.',
      cabe: (e) => Boolean(e.campo && jaAdiantada(e)),
      oferece: (e) => Boolean(e.campo?.setores.length),
      passos: [
        pausar,
        { quando: pausado, texto: 'Toque em Áreas.', alvo: em('#organizar-areas') },
        { quando: assunto('areas'), texto: 'Aqui você arruma tudo de uma vez, ou abre uma área para mexer nela. Toque em Abrir, ou crie uma Horta.', alvo: () => em('#painel [data-campo^="setor-"]')() ?? em('#painel [data-campo="novo-horta"]')() },
        { quando: desenha('setor'), texto: 'Arraste o dedo na terra para marcar a área. Dois dedos andam com o mapa.' },
        { quando: () => desenha('setor')() && Boolean(o.desenhando()?.marcado), texto: 'Marcou tudo? Toque em Pronto.', alvo: em('#pronto-desenho') },
      ],
      feita: () => assunto('setor')(),
      fim: 'Em cima estão as outras áreas. Aqui você troca a cultura, traz pessoas e muda o tamanho.',
    },
    {
      id: 'equipe',
      nome: 'Quantas pessoas pôr',
      icone: 'setor',
      convite: 'Agora cada área tem uma equipe, que planta e colhe. O jogo diz quantas pessoas ela pede.',
      cabe: (e) => Boolean(e.campo?.setores.length && e.gente?.ajudantes.length),
      oferece: (e) => Boolean((e.campo?.setores.length ?? 0) > 1 && (e.gente?.ajudantes.length ?? 0) > 3),
      passos: [
        pausar,
        { quando: pausado, texto: 'Toque em Áreas.', alvo: em('#organizar-areas') },
        { quando: assunto('areas'), texto: 'Cada área diz se sobra ou falta gente. Toque em Repartir: pessoas e tratores vão para onde fazem falta.', alvo: em('#painel [data-campo="repartir"]') },
      ],
      feita: (ev) => ev.some((x) => x.tipo === 'repartiu'),
      fim: 'Pronto. Quem termina a sua área ajuda a vizinha. Para mudar uma só, toque nela.',
    },
    {
      id: 'ajudantes',
      nome: 'Mandar nos ajudantes',
      icone: 'livre',
      convite: 'Dá para escolher o serviço de cada ajudante e marcar onde ele trabalha.',
      cabe: (e) => Boolean(e.gente?.ajudantes.length),
      oferece: (e) => Boolean(e.gente?.ajudantes.length),
      passos: [
        pausar,
        { quando: pausado, texto: 'Toque em Ajudantes.', alvo: em('#organizar-gente') },
        { quando: assunto('gente'), texto: 'Toque na seta do ajudante que você quer.', alvo: em('#painel [data-ajudante]') },
      ],
      feita: () => assunto('ajudante')(),
      fim: 'Em cima estão todos: toque em outro para trocar, sem voltar. Embaixo, escolha o serviço e a área.',
    },
    {
      id: 'estrada',
      nome: 'Fazer estrada',
      icone: 'estrada',
      convite: 'Estrada ligando a casa a uma área faz ela render até 40% mais.',
      cabe: (e) => Boolean(e.campo && (e.campo.estradas.length || Object.keys(e.lotes).length >= LOTES_PARA_A_ESTRADA)),
      oferece: (e) => Boolean(e.campo && !e.campo.estradas.length && Object.keys(e.lotes).length >= LOTES_PARA_A_ESTRADA),
      passos: [
        pausar,
        { quando: pausado, texto: 'Toque em Estrada.', alvo: em('#organizar-estrada') },
        { quando: desenha('estrada'), texto: 'Arraste o dedo no chão, saindo da estrada da caminhonete até a horta. Dois dedos andam com o mapa.', alvo: () => o.mundo.sedeNaTela('caminhonete') },
        { quando: () => desenha('estrada')() && Boolean(o.desenhando()?.marcado), texto: 'Veja o preço e o que cada área ganha. Se gostou, toque em Abrir estrada.', alvo: em('#pronto-desenho') },
      ],
      feita: (ev) => ev.some((x) => x.tipo === 'abriuEstrada'),
      fim: 'Estrada aberta! Para tirar um pedaço: Estrada, Apagar. Volta metade das moedas.',
    },
    {
      id: 'fabrica',
      nome: 'Pôr uma fábrica',
      icone: 'moinho',
      convite: 'Fábrica transforma a colheita em coisa que vale mais, como farinha e queijo.',
      cabe: (e) => Boolean(e.campo && o.regras.situacaoDaIndustria(e)?.ofertas.some((f) => !f.falta)),
      oferece: (e) => Boolean(e.campo && !e.industria?.fabricas.length && o.regras.situacaoDaIndustria(e)?.ofertas.some((f) => !f.falta && f.preco <= livre(e))),
      passos: [
        abrirLoja,
        naLoja('fabricas', 'Fábricas e licenças'),
        { quando: noAssunto('fabricas'), texto: 'Escolha uma e toque no preço.', alvo: em('#painel .compra .preco:not(.falta)') },
        { quando: o.colocando, texto: 'Toque na terra onde ela vai ficar e depois em Pôr aqui.', alvo: em('#por-aqui:not(:disabled)') },
      ],
      feita: (ev) => ev.some((x) => x.tipo === 'posFabrica'),
      fim: 'Agora toque nela e diga quanto do paiol ela pode usar. Sem isso, ela fica parada.',
    },
    {
      id: 'marca',
      nome: 'Criar a sua marca',
      icone: 'marca',
      convite: 'Com uma marca, o que as fábricas fazem ganha fama e vale mais.',
      cabe: (e) => Boolean(e.industria?.fabricas.length),
      oferece: (e) => Boolean(e.industria?.fabricas.some((f) => f.reserva !== null) && !e.industria.marca),
      passos: [
        { quando: () => true, texto: 'Toque em Minha fazenda.', alvo: em('#fazenda') },
        { quando: () => ['gente', 'areas', 'pedidos', 'totais'].includes(o.assunto()?.tipo ?? ''), texto: 'Toque em Produção.', alvo: em('#painel [data-parte="cuidar"]') },
        { quando: assunto('cuidar'), texto: 'Toque no botão da sua marca.', alvo: em('#painel [data-industria="marca"]') },
      ],
      feita: () => assunto('marca')(),
      fim: 'Dê um nome e escolha a cor e o desenho. Dá para trocar quando quiser.',
    },
    {
      id: 'trator',
      nome: 'Usar o trator',
      icone: 'trator',
      convite: 'O trator colhe, prepara e planta sozinho, pelo serviço de quatro pessoas.',
      cabe: (e) => Boolean(campoDe(e)?.temEstrada),
      oferece: (e) => Boolean(e.campo && !e.campo.tratores.length && campoDe(e)?.temEstrada && campoDe(e)!.precoDoTrator <= livre(e)),
      passos: [
        abrirLoja,
        naLoja('maquinas', 'Máquinas'),
        { quando: noAssunto('maquinas'), texto: 'Toque no preço do Trator.', alvo: em('#painel [data-foco="Comprar trator"]') },
      ],
      feita: comprou('trator'),
      fim: 'Agora toque no trator, no pátio, e escolha a área. O jogo acha quem dirige.',
    },
    {
      id: 'pomar',
      nome: 'Plantar um pomar',
      icone: 'laranja',
      convite: 'Árvore se planta uma vez e dá fruta para sempre.',
      cabe: (e) => Boolean(e.campo && jaAdiantada(e)),
      oferece: (e) => Boolean(e.campo?.tratores.length && !e.campo.arvores.length),
      passos: [
        abrirLoja,
        naLoja('plantas', 'Árvores e estrada'),
        { quando: noAssunto('plantas'), texto: 'Na Laranjeira, toque em Plantar.', alvo: em('#painel [data-campo="plantar-laranja"]') },
        { quando: desenha('arvore'), texto: 'Toque numa terra sua sem planta. A árvore ocupa 2 por 2.' },
      ],
      feita: (ev) => ev.some((x) => x.tipo === 'plantouArvore'),
      fim: 'Plantada! Para os ajudantes colherem a fruta, faça ali uma área do tipo Pomar.',
    },
    {
      id: 'carreta',
      nome: 'Usar a carreta',
      icone: 'caminhonete',
      convite: 'A carreta divide as vendas com a caminhonete.',
      cabe: (e) => Boolean(campoDe(e)?.temEstrada),
      oferece: (e) => Boolean(e.campo && e.campo.carreta === null && campoDe(e)?.temEstrada && (campoDe(e)!.precoDaCarreta ?? Infinity) <= livre(e)),
      passos: [
        abrirLoja,
        naLoja('maquinas', 'Máquinas'),
        { quando: noAssunto('maquinas'), texto: 'Toque no preço da Carreta.', alvo: em('#painel [data-foco="Comprar carreta"]') },
      ],
      feita: comprou('carreta'),
      fim: 'Ela vem pela estrada, carrega e vai embora. Com a caminhonete fora, toque em Vender: a carreta leva.',
    },
    {
      id: 'agua',
      nome: 'Água e energia',
      icone: 'poco',
      convite: 'Agora dá para ter água na fazenda. Planta irrigada cresce bem mais depressa.',
      cabe: (e) => temPoco(e) || Boolean(daAgua(e)?.ofertas.some((x) => x.tipo === 'poco')),
      oferece: (e) => !temPoco(e) && Object.keys(e.lotes).length >= LOTES_PARA_A_AGUA && Boolean(daAgua(e)?.ofertas.some((x) => x.tipo === 'poco' && x.preco <= livre(e))),
      passos: [
        abrirLoja,
        naLoja('natureza', 'Água e energia'),
        { quando: noAssunto('natureza'), texto: 'O poço enche a água. Toque no preço dele.', alvo: em('#painel [data-foco="Comprar poço"]') },
        { quando: o.colocando, texto: 'Toque na terra onde ele vai ficar e depois em Pôr aqui. Dois poços perto dividem a água.', alvo: em('#por-aqui:not(:disabled)') },
      ],
      feita: (ev) => ev.some((x) => x.tipo === 'posObra' && x.obra === 'poco'),
      fim: 'Agora ponha um irrigador no meio da horta, que é quem leva a água às plantas. Toque numa obra para melhorar ou mudar.',
    },
    {
      id: 'rotacao',
      nome: 'Rotação',
      icone: 'feijao',
      convite: 'A horta pode alternar culturas: o solo fica forte e a colheita rende mais.',
      cabe: (e) => Boolean(daAgua(e)?.mapas.includes('solo')),
      oferece: rotacaoSolta,
      passos: [
        { quando: () => true, texto: 'Toque em Minha fazenda.', alvo: em('#fazenda') },
        { quando: () => ['gente', 'pedidos', 'totais', 'cuidar'].includes(o.assunto()?.tipo ?? ''), texto: 'Toque em Áreas.', alvo: em('#painel [data-parte="areas"]') },
        { quando: assunto('areas'), texto: 'Abra uma horta.', alvo: em('#painel [data-campo^="setor-"]') },
        { quando: assunto('setor'), texto: 'Toque em Alternar culturas.', alvo: em('#painel [data-campo="alternar"]') },
        { quando: () => assunto('setor')() && Boolean(achar('#ligar-rotacao')), texto: 'Escolha 2 ou 3, na ordem, e toque em Ligar rotação.', alvo: () => em('#ligar-rotacao:not(:disabled)')() ?? em('#painel [data-rotacao][aria-pressed="false"]')() },
      ],
      feita: (ev) => ev.some((x) => x.tipo === 'mudouRotacao'),
      fim: 'Ligada! Quem trabalha ali alterna sozinho, e a força do solo sobe aos poucos.',
    },
    {
      id: 'metas',
      nome: 'Metas',
      icone: 'estrela',
      convite: 'A fazenda agora tem metas. Cada uma cumprida dá moedas e uma bandeirinha no quintal.',
      cabe: (e) => Boolean(e.metas),
      oferece: (e) => e.metas?.feitas === 0,
      passos: [
        { quando: () => true, texto: 'Toque em Minha fazenda.', alvo: em('#fazenda') },
        { quando: () => ['gente', 'areas', 'pedidos', 'cuidar'].includes(o.assunto()?.tipo ?? ''), texto: 'Toque em Metas.', alvo: em('#painel [data-parte="totais"]') },
      ],
      feita: () => assunto('totais')(),
      fim: 'São três de cada vez. Pronta, toque em Receber. Não gostou de uma, toque em Trocar.',
    },
  ];

  // ---------------------------------------------------------------- o cartão
  const titulo = el('strong', { class: 'titulo-da-licao' });
  const texto = el('p', {});
  const depois = el('button', { type: 'button', class: 'pular', id: 'licao-depois', aoClicar: () => acabar() }, 'Depois');
  const seguir = el('button', { type: 'button', class: 'forte', id: 'licao-seguir', aoClicar: () => (fase === 'convite' && atual ? comecar(atual.id) : acabar()) }, 'Ver como faz');
  const cartao = el('div', { class: 'tutorial licao papel', id: 'licao', role: 'status' }, titulo, texto, el('div', {}, depois, seguir));
  const mao = el('div', { class: 'maozinha', id: 'maozinha-da-licao', 'aria-hidden': 'true' }, icone('livre'));
  cartao.hidden = mao.hidden = true;
  o.camada.append(mao);

  let atual: Licao | null = null;
  let fase: 'convite' | 'passos' | 'fim' = 'convite';
  let passo: Passo | null = null;
  let fezPausa = false;
  let quadro = 0;
  let proximaOferta = 0;

  function mostrar(): void {
    cartao.hidden = !atual || (fase === 'convite' && o.ocupada());
    if (!atual) return;
    escrever(titulo, fase === 'convite' ? `Lição: ${atual.nome}` : atual.nome);
    if (fase === 'convite') escrever(texto, atual.convite);
    else if (fase === 'fim') escrever(texto, atual.fim);
    else {
      passo = atual.passos.findLast((p) => p.quando()) ?? null;
      if (passo) escrever(texto, passo.texto);
    }
    depois.hidden = fase === 'fim';
    escrever(depois, fase === 'convite' ? 'Depois' : 'Sair da lição');
    seguir.hidden = fase === 'passos';
    escrever(seguir, fase === 'convite' ? 'Ver como faz' : 'Entendi');
  }

  function acabar(): void {
    if (!atual) return;
    vistas.add(atual.id);
    guardar('licoes', [...vistas].join(','));
    atual = passo = null;
    cancelAnimationFrame(quadro);
    mao.hidden = true;
    proximaOferta = performance.now() + ENTRE_OFERTAS_MS;
    mostrar();
  }

  function comecar(id: IdLicao): void {
    o.limpar();
    atual = LICOES.find((l) => l.id === id)!;
    fase = 'passos';
    fezPausa = pausado();
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(animar);
    mostrar();
  }

  function animar(ms: number): void {
    quadro = requestAnimationFrame(animar);
    const alvo = fase === 'passos' && !o.ocupada() ? passo?.alvo?.() : null;
    mao.hidden = !alvo;
    if (!alvo) return;
    const { clientWidth: l, clientHeight: a } = o.raiz;
    const aperto = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(0, Math.sin(((ms % CICLO_MS) / CICLO_MS) * Math.PI * 2));
    mao.style.transform = `translate(${Math.min(l - 40, Math.max(20, alvo.x)) - 16}px, ${Math.min(a - 40, Math.max(20, alvo.y)) - 4}px) scale(${1 - 0.14 * aperto})`;
  }

  return {
    cartao,
    /** Convite ou lição na tela: os outros avisos esperam. */
    get ativa() {
      return atual !== null;
    },
    /** No meio dos passos. */
    get andando() {
      return atual !== null && fase !== 'convite';
    },
    /** As que já servem para esta fazenda, para o menu. */
    lista: () => LICOES.filter((l) => l.cabe(o.jogo.estado)).map(({ id, nome, icone: desenho }) => ({ id, nome, icone: desenho, vista: vistas.has(id) })),
    comecar,
    /** A cada mudança e a cada meio segundo. */
    conferir(eventos: readonly Evento[]): void {
      if (pausado()) fezPausa = true;
      if (atual && fase === 'passos' && atual.feita(eventos)) fase = 'fim';
      if (atual && fase === 'convite' && !atual.oferece(o.jogo.estado)) {
        atual = null; // vendeu, desfez ou já fez sozinho: o convite perdeu a hora
      }
      if (!atual && !o.ocupada() && !o.assunto() && !o.desenhando() && !o.colocando() && !pausado() && performance.now() >= proximaOferta) {
        atual = LICOES.find((l) => !vistas.has(l.id) && l.oferece(o.jogo.estado)) ?? null;
        fase = 'convite';
      }
      mostrar();
    },
    destruir(): void {
      cancelAnimationFrame(quadro);
      mao.remove();
    },
  };
}
