import { LOTES_PARA_A_ESTRADA } from '../dados';
import { LUGAR_DO_BICHO, PRODUTOS, quadradoDoQuarto, tempoDeJogo, type ChaveQuarto, type CriarTela, type Estado, type Evento, type Ponto } from '../contratos';
import type { Assunto } from './compras';
import { el } from './elementos';
import { icone } from './icones';
import { guardar, lembrar } from './memoria';

/**
 * AS NOVIDADES DA ETAPA 2, uma de cada vez: a mãozinha mostra onde tocar, com uma frase. É um passo só,
 * acaba quando o jogador faz (ou diz "Entendi") e não volta.
 */
type Opcoes = Parameters<CriarTela>[0];

export interface OpcoesDaApresentacao extends Pick<Opcoes, 'raiz' | 'jogo' | 'regras' | 'mundo' | 'hora'> {
  readonly camada: HTMLElement;
  readonly cesto: HTMLElement;
  readonly semente: HTMLElement;
  readonly regador: HTMLElement;
  assunto(): Assunto['tipo'] | null;
  sementesAbertas(): boolean;
  /** Menu aberto ou o tutorial do começo: espera. */
  ocupada(): boolean;
}

type Id = 'bicho-licenca' | 'bicho-por' | 'bicho-racao' | 'bicho-recolher' | 'bicho-adubo' | 'quadro' | 'paiol' | 'licenca' | 'semente-nova' | 'preco' | 'contratar' | 'funcao' | 'area' | DaEtapa5 | DaEtapa6;

interface Novidade {
  readonly id: Id;
  readonly texto: string;
  serve(estado: Estado): boolean;
  /** Já fez o que se ia mostrar. */
  feita(eventos: readonly Evento[]): boolean;
  alvo(): Ponto;
}

const CICLO_MS = 1600;

/** Já passou do começo: mais de um lote ou gente trabalhando. */
export const jaAdiantada = (e: Estado): boolean => Object.keys(e.lotes).length > 1 || Boolean(e.gente?.ajudantes.some((a) => a.funcao !== null));
/** As da Etapa 5: estas uma fazenda adiantada também vê, que são novas para ela. */
type DaEtapa5 = 'longe' | 'estrada' | 'trator' | 'motorista' | 'pomar' | 'carreta' | 'curral';

type DaEtapa6 = 'fabrica' | 'marca' | 'ajudante-fabrica';

export function criarApresentacoes(o: OpcoesDaApresentacao) {
  const guardadas = lembrar('novidades');
  const vistas = new Set((guardadas ?? '').split(',').filter(Boolean));
  // Num aparelho novo, quem já está adiantado não precisa ser apresentado ao que usa faz tempo.
  const veterano = guardadas === null && jaAdiantada(o.jogo.estado);
  const texto = el('p', {});
  const cartao = el(
    'div',
    { class: 'tutorial novidade papel', id: 'novidade', role: 'status' },
    texto,
    el('div', {}, el('button', { type: 'button', class: 'forte', id: 'entendi', aoClicar: () => atual && acabar(atual) }, 'Entendi')),
  );
  const mao = el('div', { class: 'maozinha', id: 'maozinha-nova', 'aria-hidden': 'true' }, icone('livre'));
  cartao.hidden = mao.hidden = true;
  o.camada.append(mao);

  const meioDe = (alvo: HTMLElement): Ponto => {
    const [a, b] = [alvo.getBoundingClientRect(), o.raiz.getBoundingClientRect()];
    return { x: a.x + a.width / 2 - b.x, y: a.y + a.height / 2 - b.y };
  };
  const agora = () => tempoDeJogo(o.jogo.estado.relogio, o.hora());

  const precisa = (e: Estado) => (e.gente?.ajudantes ?? []).findIndex((a) => a.funcao === null);
  const semArea = (e: Estado) => (e.gente?.ajudantes ?? []).findIndex((a) => a.funcao !== null && a.funcao !== 'galinhas' && a.funcao !== 'vender' && a.area.length === 0);

  /** Um lugar (ou a primeira caixa) que a licença já deixa pôr e ainda não foi posto. */
  const porPor = (e: Estado) => e.bichos?.licencas.find((l) => (l === 'abelha' ? e.bichos!.colmeias.length === 0 : !e.bichos!.lugares[LUGAR_DO_BICHO[l]]));
  const semRacao = (e: Estado) => (['vaca', 'porco'] as const).find((b) => e.bichos?.lugares[LUGAR_DO_BICHO[b]] && e.bichos.reserva[b] === null);
  const noLugar = (quarto: ChaveQuarto) => {
    const { x, y } = quadradoDoQuarto(quarto, 14);
    return o.mundo.pontoNaTela({ x, y });
  };

  const NOVIDADES: readonly Novidade[] = [
    {
      id: 'funcao',
      texto: 'Toque no ajudante e escolha o serviço dele.',
      serve: (e) => precisa(e) >= 0,
      feita: (_eventos) => Boolean(o.jogo.estado.gente?.ajudantes.some((a) => a.funcao !== null)),
      alvo: () => o.mundo.ajudanteNaTela(Math.max(0, precisa(o.jogo.estado))),
    },
    {
      id: 'area',
      texto: 'Toque no ajudante e pinte onde ele trabalha.',
      serve: (e) => semArea(e) >= 0,
      feita: (_eventos) => Boolean(o.jogo.estado.gente?.ajudantes.some((a) => a.area.length > 0)),
      alvo: () => o.mundo.ajudanteNaTela(Math.max(0, semArea(o.jogo.estado))),
    },
    {
      id: 'quadro',
      texto: 'Chegaram os pedidos! Toque no quadro, ao lado da porteira.',
      serve: (e) => Boolean(e.negocio),
      feita: () => o.assunto() === 'pedidos',
      alvo: () => o.mundo.sedeNaTela('quadro'),
    },
    {
      id: 'paiol',
      texto: 'Toque no cesto para guardar no paiol.',
      serve: (e) => Boolean(e.negocio) && PRODUTOS.some((p) => (e.cesto[p] ?? 0) > 0),
      feita: (eventos) => eventos.some((ev) => ev.tipo === 'guardou'),
      alvo: () => meioDe(o.cesto),
    },
    {
      id: 'licenca',
      texto: 'Subiu de nível! Toque na casa e escolha uma cultura nova.',
      serve: (e) => Boolean(o.regras.ofertaDeLicenca(e)?.culturas.length),
      feita: (eventos) => o.assunto() === 'melhorias' || eventos.some((ev) => ev.tipo === 'comprouLicenca'),
      alvo: () => o.mundo.sedeNaTela('casa'),
    },
    {
      id: 'semente-nova',
      texto: 'Cultura nova! Ela está nas sementes.',
      serve: (e) => Boolean(e.negocio?.licencas.length),
      feita: (eventos) => o.sementesAbertas() || eventos.some((ev) => ev.tipo === 'plantou'),
      alvo: () => meioDe(o.semente),
    },
    {
      id: 'preco',
      texto: 'O preço muda: a seta no Vender mostra se hoje pagam mais ou menos.',
      serve: (e) => Boolean(e.negocio) && PRODUTOS.some((p) => (e.cesto[p] ?? 0) > 0 && o.regras.precoDeHoje(e, p, agora()).parte !== 1),
      feita: (eventos) => eventos.some((ev) => ev.tipo === 'caminhoneteSaiu'),
      alvo: () => meioDe(document.getElementById('vender')!),
    },
    {
      id: 'bicho-licenca',
      texto: 'Já dá para ter um bicho! Toque na casa e abra Licenças.',
      serve: (e) => Boolean(o.regras.ofertaDeLicenca(e)?.bicho) && (o.regras.ofertaDeLicenca(e)?.precoDoBicho ?? Infinity) <= e.moedas,
      feita: (eventos) => eventos.some((ev) => ev.tipo === 'comprouLicencaDeBicho'),
      alvo: () => o.mundo.sedeNaTela('casa'),
    },
    {
      id: 'bicho-por',
      texto: 'Agora ponha o lugar dele: toque na casa e abra Bichos.',
      serve: (e) => porPor(e) !== undefined,
      feita: (eventos) => eventos.some((ev) => ev.tipo === 'pos'),
      alvo: () => o.mundo.sedeNaTela('casa'),
    },
    {
      id: 'bicho-racao',
      texto: 'O bicho está com fome. Toque nele e escolha quanto do paiol pode comer.',
      serve: (e) => semRacao(e) !== undefined,
      feita: () => Object.values(o.jogo.estado.bichos?.reserva ?? {}).some((r) => r !== null),
      alvo: () => noLugar(o.jogo.estado.bichos!.lugares[LUGAR_DO_BICHO[semRacao(o.jogo.estado) ?? 'vaca']]!),
    },
    {
      id: 'bicho-recolher',
      texto: 'Tem produto pronto! Toque no balão para recolher.',
      serve: (e) => Boolean(e.bichos && (e.bichos.pronto.leite || e.bichos.pronto.trufa)),
      feita: (eventos) => eventos.some((ev) => ev.tipo === 'recolheuDosBichos'),
      alvo: () => noLugar(o.jogo.estado.bichos!.lugares[o.jogo.estado.bichos!.pronto.leite ? 'curral' : 'chiqueiro']!),
    },
    {
      id: 'bicho-adubo',
      texto: 'Saiu adubo! Toque no Regador e escolha Adubo.',
      serve: (e) => Boolean(e.bichos?.adubo),
      feita: (eventos) => eventos.some((ev) => ev.tipo === 'adubou'),
      alvo: () => meioDe(o.regador),
    },
    {
      id: 'contratar',
      texto: 'Já dá para ter ajuda! Toque na casa e contrate um ajudante.',
      serve: (e) => !e.gente && (o.regras.situacaoDaGente(e)?.precoDoAjudante ?? Infinity) <= e.moedas,
      feita: (eventos) => eventos.some((ev) => ev.tipo === 'contratou'),
      alvo: () => o.mundo.sedeNaTela('casa'),
    },
  ];

  // Só o que ela já usa: o que ainda for novidade para a fazenda continua sendo mostrado.
  if (veterano) {
    const { bichos, negocio, gente } = o.jogo.estado;
    const emUso = (id: Id) => (id.startsWith('bicho-') ? bichos : id === 'contratar' || id === 'funcao' || id === 'area' ? gente : negocio);
    for (const n of NOVIDADES) if (emUso(n.id)) vistas.add(n.id);
  }
  const daCasa = () => o.mundo.sedeNaTela('casa');
  const campoDe = (e: Estado) => o.regras.situacaoDoCampo(e);
  const temLote = (e: Estado) => Object.keys(e.lotes).length >= LOTES_PARA_A_ESTRADA;
  const etapa5: readonly Novidade[] = [
    { id: 'longe', texto: 'Sua fazenda virou setores! Toque na casa e abra Campo.', serve: (e) => Boolean(e.campo?.setores.length), feita: () => o.assunto() === 'melhorias' || o.assunto() === 'setor', alvo: daCasa },
    { id: 'estrada', texto: 'Uma estrada faz o setor render mais. Toque na casa, Campo, Desenhar.', serve: (e) => Boolean(e.campo && !e.campo.estradas.length && temLote(e)), feita: (ev) => ev.some((x) => x.tipo === 'abriuEstrada'), alvo: daCasa },
    { id: 'trator', texto: 'Já dá para ter trator! Toque na casa e abra Campo.', serve: (e) => Boolean(e.campo && !e.campo.tratores.length && campoDe(e)?.temEstrada && campoDe(e)!.precoDoTrator <= e.moedas), feita: (ev) => ev.some((x) => x.tipo === 'comprouVeiculo' && x.veiculo === 'trator'), alvo: daCasa },
    { id: 'motorista', texto: 'Trator sem motorista: abra um setor na estrada e toque no + do Trator.', serve: (e) => Boolean(campoDe(e)?.tratoresLivres), feita: () => Boolean(o.jogo.estado.gente?.ajudantes.some((a) => a.funcao === 'trator')), alvo: daCasa },
    { id: 'pomar', texto: 'Agora há pomar: laranjeira e bananeira, na aba Campo da casa.', serve: (e) => Boolean(e.campo?.tratores.length && !e.campo.arvores.length), feita: (ev) => ev.some((x) => x.tipo === 'plantouArvore'), alvo: daCasa },
    { id: 'carreta', texto: 'Uma carreta vende junto com a caminhonete. Veja na aba Campo.', serve: (e) => Boolean(e.campo && e.campo.carreta === null && campoDe(e)?.temEstrada && (campoDe(e)!.precoDaCarreta ?? Infinity) <= e.moedas), feita: (ev) => ev.some((x) => x.tipo === 'comprouVeiculo' && x.veiculo === 'carreta'), alvo: daCasa },
  ];
  const industria = (e: Estado) => o.regras.situacaoDaIndustria(e);
  const etapa6: readonly Novidade[] = [
    { id: 'fabrica', texto: 'Já dá para ter fábrica! Toque na casa e abra Fábricas.', serve: (e) => Boolean(e.campo && !e.industria?.fabricas.length && industria(e)?.ofertas.some((f) => !f.falta && f.preco <= e.moedas - o.regras.reservado(e))), feita: (ev) => ev.some((x) => x.tipo === 'posFabrica'), alvo: daCasa },
    { id: 'marca', texto: 'Dê um nome à sua marca: o que é feito passa a ganhar fama. Na aba Fábricas.', serve: (e) => Boolean(e.industria?.fabricas.some((f) => f.reserva !== null) && !e.industria.marca), feita: (ev) => ev.some((x) => x.tipo === 'mudouAMarca') || o.assunto() === 'marca', alvo: daCasa },
    { id: 'ajudante-fabrica', texto: 'Um ajudante na função Fábrica enche as filas sozinho. Toque num ajudante para trocar.', serve: (e) => Boolean(e.gente?.ajudantes.length && (e.industria?.fabricas.length ?? 0) > 1 && !e.gente.ajudantes.some((a) => a.funcao === 'fabrica')), feita: (ev) => o.assunto() === 'ajudante' || ev.some((x) => x.tipo === 'ajudanteFez' && x.funcao === 'fabrica'), alvo: daCasa },
  ];
  const TODAS = [...NOVIDADES, ...etapa5, ...etapa6];

  let atual: Novidade | null = null;
  let quadro = 0;

  function acabar(qual: Novidade): void {
    vistas.add(qual.id);
    guardar('novidades', [...vistas].join(','));
    if (atual === qual) esconder();
  }

  function esconder(): void {
    atual = null;
    cancelAnimationFrame(quadro);
    cartao.hidden = mao.hidden = true;
  }

  /** A mãozinha, a cada quadro: o mapa pode estar andando. Fora da tela, ela encosta na beira daquele lado. */
  function animar(ms: number): void {
    quadro = requestAnimationFrame(animar);
    if (!atual) return;
    const em = atual.alvo();
    const { clientWidth: l, clientHeight: a } = o.raiz;
    const aperto = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(0, Math.sin(((ms % CICLO_MS) / CICLO_MS) * Math.PI * 2));
    const x = Math.min(l - 40, Math.max(20, em.x));
    const y = Math.min(a - 60, Math.max(20, em.y));
    mao.style.transform = `translate(${x - 16}px, ${y - 4}px) scale(${1 - 0.14 * aperto})`;
    mao.hidden = false;
  }

  return {
    cartao,
    get ativa() {
      return atual !== null;
    },
    /** Qual convite está na tela. */
    get qual() {
      return atual?.id ?? null;
    },
    /** A cada mudança e a cada meio segundo. */
    conferir(eventos: readonly Evento[]) {
      const { estado } = o.jogo;
      for (const n of TODAS) if (!vistas.has(n.id) && n.serve(estado) && n.feita(eventos)) acabar(n);
      // Com um painel aberto ou o menu, a mãozinha sai da frente.
      const livre = !o.ocupada() && o.assunto() === null && !o.sementesAbertas();
      const proxima = livre ? (TODAS.find((n) => !vistas.has(n.id) && n.serve(estado)) ?? null) : null;
      if (proxima === atual) return;
      esconder();
      if (!proxima) return;
      atual = proxima;
      texto.textContent = proxima.texto;
      cartao.hidden = false;
      quadro = requestAnimationFrame(animar);
    },
    destruir() {
      cancelAnimationFrame(quadro);
      mao.remove();
    },
  };
}
