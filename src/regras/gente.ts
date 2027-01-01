import {
  LADO_DO_QUARTO,
  LADO_DO_LOTE,
  abrirChave,
  comoTempoDeJogo,
  daEquipe,
  eEstrada,
  QUINTAL_PADRAO,
  quadradoDoIndice,
  type Ajudante,
  type Arvore,
  type Bichos,
  type ChaveLote,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type Gente,
  type IdCultura,
  type IdProduto,
  type Industria,
  type Lote,
  type Negocio,
  type Produtos,
  type Quadrado,
  type Setor,
  type SituacaoDaGente,
  type TempoDeJogo,
  type Viagem,
} from '../contratos';
import {
  COLHEITAS_ADUBADAS,
  DADOS_DAS_ARVORES,
  DADOS_DAS_CULTURAS,
  DADOS_DAS_CULTURAS as CULTURAS_DOS_DADOS,
  MINUTOS_DE_RESERVA,
  MOEDAS_POR_XP,
  NIVEIS_DO_AJUDANTE,
  FOLGA_DO_TRATOR,
  QUADRADOS_DO_TRATOR,
  PRECO_DA_VELOCIDADE,
  PRECO_DO_AJUDANTE,
  PRECO_DO_ALOJAMENTO,
  PRESSA_DA_IRRIGACAO,
  PRESSA_DA_REGA,
  QUADRADOS_POR_TAREFA,
  RENDE_RACAO,
  SALARIO,
  SEGUNDOS_DA_TAREFA,
  SEGUNDOS_ENTRE_VENDAS,
  SEGUNDOS_ATE_NOVO_PEDIDO,
  segundosDaViagem,
  SEGUNDOS_DE_ESPERA,
  SUBIDA_DA_VELOCIDADE,
  PASSO_DO_AJUDANTE, POTENCIA_DO_AJUDANTE,
  PASSO_DO_ALOJAMENTO, POTENCIA_DO_ALOJAMENTO,
  SUCATA,
  vagasDaCasa,
  VAGAS_POR_ALOJAMENTO,
} from '../dados';
import { precoQueCresce } from './precos';
import { alimentarBichos, comMel, curtir, produzir, proximoDosBichos, rendimento } from './bichos';
import { foraDoUso, frutasDaArvore, ligacao, sobraDaEstrada, type Ligacao } from './campo';
import { comFama, comServicoNaFila, oQueFazer, proximaFornada, trabalharNasFabricas } from './industria';
import { duracaoDaCarreta } from './viagem';
import { NADA_GUARDADO, guardado, lugarPara, produzindo, type Guardado } from './guardado';
import { COM_FOME, botaEm, ovosDa, ovosNoNinho, situacaoDaGalinha } from './galinhas';
import { comBonus, precoComum, valorDaVenda, vendasDepois } from './mercado';
import { Caderno, molhadoDoLote, proximaDaRotacao, rotacaoDe, sobraDoSolo } from './natureza';
import { comExperiencia, culturasLiberadas } from './niveis';
import { cabeNoPaiol, semOsItens, somar } from './paiol';
import { comPedidoNovo } from './pedidos';
import { tamanhoDoCesto } from './precos';
import { produziu, type Producao } from './totais';

/**
 * OS AJUDANTES NO TEMPO
 *
 * `avancarGente` anda de tarefa em tarefa, na ordem em que terminam, até `agora`. Perto ou longe da
 * tela, jogo aberto ou fechado, é esta função. Para doze horas com cem ajudantes caberem em poucos
 * milissegundos, os lotes viram listas de números enquanto a conta anda.
 */
const DURA = SEGUNDOS_DA_TAREFA * 1000;
const PAGA = SALARIO;
const CULTURAS = DADOS_DAS_CULTURAS;
const ESPERA = SEGUNDOS_DE_ESPERA * 1000;
/** Só o que terminou há pouco vira evento: o resto ninguém viu acontecer. */
const RECENTE = 3000;
const NO_QUARTO = LADO_DO_QUARTO * LADO_DO_QUARTO;

/** Quem vende só leva o que passa do limite, de pouco em pouco: ele, quem colhe e quem dirige olham de novo a cada tarefa. */
const esperaDe = ({ base, equipe }: Pick<Vivo, 'base' | 'equipe'>) => (base.funcao === 'vender' || base.funcao === 'trator' || base.funcao === 'colher' || base.funcao === 'fabrica' || equipe ? DURA : ESPERA);

export const casasPorTarefa = ({ nivel }: Ajudante): number => QUADRADOS_POR_TAREFA + nivel;
/** Quem cuida das fábricas arruma a fila de uma por vez, e com a prática, de mais. */
export const fabricasPorTarefa = ({ nivel }: Pick<Ajudante, 'nivel'>): number => 1 + nivel;

const preco = (base: number, subida: number, n: number) => Math.round(base * (1 + subida) ** n);

/** A reserva inteira: 2 minutos do salário de quem tem serviço, haja ou não moeda para tanto. */
export function reservaCheia({ gente }: Pick<Estado, 'gente'>): number {
  const comServico = gente?.ajudantes.filter((a) => a.funcao !== null).length ?? 0;
  return comServico * Math.ceil((MINUTOS_DE_RESERVA * 60) / SEGUNDOS_DA_TAREFA) * SALARIO;
}

export const reservado = (estado: Estado): number => Math.min(estado.moedas, reservaCheia(estado));

/** Dá para pagar uma semente? A mais barata usa qualquer moeda; as outras, só o que passa da reserva. */
export const podeSemear = (moedas: number, custo: number, reserva: number): boolean =>
  custo === 0 || (moedas >= custo && (custo <= SEMENTE_MAIS_BARATA || moedas - reserva >= custo));

export const SEMENTE_MAIS_BARATA = Math.min(...Object.values(CULTURAS_DOS_DADOS).map((c) => c.semente));

export function vagasDeAjudante({ casa, gente }: Estado): number {
  return vagasDaCasa(casa) + (gente?.alojamento ?? 0) * VAGAS_POR_ALOJAMENTO;
}

export function situacaoDaGente(estado: Estado): SituacaoDaGente {
  const tem = estado.gente?.ajudantes.length ?? 0;
  const vagas = vagasDeAjudante(estado);
  return {
    vagas,
    precoDoAjudante: tem < vagas ? precoQueCresce(PRECO_DO_AJUDANTE, PASSO_DO_AJUDANTE, POTENCIA_DO_AJUDANTE, tem) : null,
    precoDoAlojamento:
      estado.casa < 3 ? null : precoQueCresce(PRECO_DO_ALOJAMENTO, PASSO_DO_ALOJAMENTO, POTENCIA_DO_ALOJAMENTO, estado.gente?.alojamento ?? 0),
  };
}

export function precoDaVelocidade(estado: Estado, ajudante: number): number | null {
  const quem = estado.gente?.ajudantes[ajudante];
  return quem && quem.nivel < NIVEIS_DO_AJUDANTE ? preco(PRECO_DA_VELOCIDADE, SUBIDA_DA_VELOCIDADE, quem.nivel) : null;
}

const AREA_DE_CASA: readonly ChaveQuarto[] = ['0,0:0', '0,0:1', '0,0:2', '0,0:3'];

// O que há em cada quadrado, em número.
// 0: não é do jogador.
const SUJO = 1; // mato ou tralha
const LIMPO = 2;
const PREPARADO = 3;
const PLANTADO = 4;

/** Um lote em listas de números. `mexidos` guarda o que mudou, para voltar a ser lote no fim. */
interface Grade {
  readonly lote: Lote;
  readonly tipo: Uint8Array;
  readonly pronta: Float64Array;
  readonly reservado: Uint8Array;
  readonly mexidos: Map<number, Quadrado>;
  /** Por quarto e tipo, quantos há: quem não tem o que fazer ali nem olha. */
  readonly quantos: Int32Array;
  /** Por quarto, quando a primeira planta fica pronta (pode ser mais cedo que isso, nunca mais tarde). */
  readonly cedo: Float64Array;
  /** Por quarto: até quando não adianta olhar de novo para colher, se o paiol for o mesmo (`paiol`). */
  readonly nada: Float64Array;
  readonly paiol: Float64Array;
  /** Posição do canto de cada árvore e qual é ela na lista. */
  readonly arvores: Map<number, number>;
  /** O que algum irrigador alcança (Etapa 7); `null` se nada. */
  readonly molhado: Uint8Array | null;
}

const TIPOS = 5;
const quartoDe = (i: number) => (i % LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 1) + (i < 72 ? 0 : 2);

interface Chao {
  readonly fora: ReadonlySet<string>;
  readonly quartos: Estado['quartos'] | null;
  readonly tipo: Uint8Array;
  readonly pronta: Float64Array;
  readonly ultima: number;
}
const abertos = new WeakMap<Lote, Chao>();
/**
 * O lote em listas de números. Com o jogo aberto a conta recomeça a cada passo, e quase nenhum lote mudou: o mesmo lote,
 * com as mesmas obras em volta, já está aberto. Quem usa copia, porque a conta escreve por cima.
 */
function abrirLote(lote: Lote, fora: ReadonlySet<string>, quartos: Estado['quartos'] | null): Chao {
  const antes = abertos.get(lote);
  if (antes?.fora === fora && antes.quartos === quartos) return antes;
  const tipo = new Uint8Array(lote.quadrados.length);
  const pronta = new Float64Array(lote.quadrados.length);
  let ultima = 0;
  for (let i = 0; i < tipo.length; i++) {
    const onde = quadradoDoIndice(lote, i);
    if (eEstrada(onde) || (quartos && !quartos[quartoDe(i)]) || (fora.size && fora.has(`${onde.x},${onde.y}`))) continue;
    const q = lote.quadrados[i]!;
    tipo[i] = tipoDe(q);
    if (q.planta) {
      pronta[i] = prontaEm(q.planta.cultura, q.planta.plantadaEm, q.planta.regadaEm, q.planta.irrigada);
      ultima = Math.max(ultima, pronta[i]!);
    }
  }
  const chao: Chao = { fora, quartos, tipo, pronta, ultima };
  abertos.set(lote, chao);
  return chao;
}

/** Os 36 índices de cada quarto dentro do lote. */
const INDICES: readonly (readonly number[])[] = [0, 1, 2, 3].map((q) =>
  Array.from({ length: NO_QUARTO }, (_, i) => {
    const linha = Math.floor(q / 2) * LADO_DO_QUARTO + Math.floor(i / LADO_DO_QUARTO);
    return linha * LADO_DO_LOTE + (q % 2) * LADO_DO_QUARTO + (i % LADO_DO_QUARTO);
  }),
);

interface Pedaco {
  readonly chave: ChaveQuarto;
  readonly grade: Grade;
  readonly indices: readonly number[];
  readonly q: number;
}

interface Vivo {
  funcao: Ajudante['funcao'];
  readonly base: Ajudante;
  readonly equipe: boolean;
  area: Pedaco[];
  tarefa: Ajudante['tarefa'];
  /** O quarto da tarefa, já aberto: ler o texto a cada tarefa custava mais que a tarefa. */
  pedaco: Pedaco | null;
  terminaEm: number;
  cursor: number;
  feito: number;
}

/** `producao` recebe o que se colheu, recolheu e fabricou neste tempo, tenha virado evento ou não. */
export function avancarGente(estado: Estado, agora: TempoDeJogo, eventos: Evento[], producao: Producao = {}, etapa7 = false): Estado {
  const { bichos } = estado;
  const gente = estado.gente ?? SEM_GENTE;
  const haBicho = bichos !== undefined && proximoDosBichos(bichos) <= agora;
  if (!haBicho && proximaFornada(estado.industria) > agora && !gente.ajudantes.some((a) => a.terminaEm <= agora)) return estado;
  const conta = new Conta(estado, gente, producao, etapa7);
  const novo = conta.ate(agora, eventos);
  if (conta.semSalarioDesde !== null) eventos.push({ tipo: 'faltouSalario', desde: comoTempoDeJogo(conta.semSalarioDesde) });
  return novo;
}

const SEM_GENTE: Gente = { ajudantes: [], alojamento: 0 };

class Conta {
  private moedas: number;
  private cesto: Record<string, number>;
  private readonly sementes: Record<string, number>;
  private negocio: Negocio | undefined;
  private viagem: Viagem | null;
  private carreta: Viagem | null;
  private readonly campo: Estado['campo'];
  private readonly ligada: Ligacao;
  private arvores: Arvore[];
  private colheuFruta = false;
  private bichos: Bichos | undefined;
  private readonly fora: ReadonlySet<string>;
  private industria: Industria | undefined;
  private comeram = false;
  private agora = 0;
  private eventos: Evento[] = [];
  galinheiro: Estado['galinheiro'];
  private guardado: number;
  private cestoCheio: number;
  private readonly cabeNoCesto: number;
  private readonly cabeNoPaiol: number;
  private readonly grades = new Map<ChaveLote, Grade | null>();
  private readonly vivos: Vivo[];
  /** Fila por hora de terminar (empate: quem foi contratado antes). */
  private readonly fila: number[];
  /** A planta que mais demora: passada esta hora, nada mais amadurece sozinho. */
  private ultimaPronta = 0;
  /** Desde quando quem tem função não começa por falta de salário; `null` se há moeda. */
  semSalarioDesde: number | null = null;
  /** Quem planta também respeita a reserva: não muda enquanto a conta anda. */
  private readonly reserva: number;
  /** De qual área é cada quarto, para quem ajuda fora da sua. */
  private readonly donos = new Map<ChaveQuarto, Setor>();
  /** O chão de todas as áreas, aberto só se alguém for ajudar. */
  private deTodas: Pedaco[] | null = null;
  private readonly faz: ReadonlySet<IdProduto>;
  /** O que o paiol guarda agora: refeito quando o paiol ou o quadro mudam, ou quando chega um pedido. */
  private guarda: Guardado = NADA_GUARDADO;
  private guardaAte = 0;
  private velha = true;
  /** `lugarDe` de cada produto, até o paiol mudar. */
  private readonly lugares = new Map<IdProduto, number>();
  /** Cabe pelo menos isto de qualquer produto: com folga, nem se faz a conta de cada um. */
  private folgado = 0;
  /** Muda junto com o que cabe no paiol. */
  private vezDoPaiol = 1;
  private dosBichos: { readonly vacas: Bichos['vacas']; readonly porcos: Bichos['porcos']; readonly quando: number } | null = null;
  /** A última vez que ninguém comeu, e que nenhuma fábrica andou: com o mesmo paiol e a mesma fome, a resposta é a mesma. */
  private semComer: { readonly vacas: Bichos['vacas']; readonly porcos: Bichos['porcos']; readonly pronto: Bichos['pronto']; readonly vez: number } | null = null;
  private semFazer: { readonly industria: Industria; readonly vez: number; readonly ate: number } | null = null;
  /** Água, energia e solo; `null` sem a Etapa 7. */
  private readonly natureza: Caderno | null;
  /** Os quartos de horta em rotação; `null` se nenhum. */
  private readonly rodam: ReadonlyMap<ChaveQuarto, readonly IdCultura[]> | null = null;

  constructor(private readonly estado: Estado, private readonly gente: Gente, private readonly producao: Producao, etapa7: boolean) {
    this.natureza = etapa7 ? new Caderno(estado) : null;
    this.reserva = reservaCheia(estado);
    this.faz = produzindo(estado);
    for (const s of estado.campo?.setores ?? []) if (s.tipo !== 'pasto') for (const q of s.quartos) if (!this.donos.has(q)) this.donos.set(q, s);
    if (etapa7 && estado.campo?.setores.some((s) => s.rotacao)) {
      const liberadas = culturasLiberadas(estado);
      const rodam = new Map<ChaveQuarto, readonly IdCultura[]>();
      for (const [quarto, setor] of this.donos) {
        const lista = rotacaoDe(setor, liberadas);
        if (lista) rodam.set(quarto, lista);
      }
      if (rodam.size) this.rodam = rodam;
    }
    this.moedas = estado.moedas;
    this.cesto = { ...estado.cesto };
    this.sementes = { ...estado.sementes };
    this.negocio = estado.negocio && { ...estado.negocio, paiol: { ...estado.negocio.paiol } };
    this.viagem = estado.viagem;
    this.galinheiro = estado.galinheiro;
    this.bichos = estado.bichos;
    this.campo = estado.campo;
    this.industria = estado.industria;
    this.ligada = ligacao(estado.campo?.estradas);
    this.arvores = [...(estado.campo?.arvores ?? [])];
    this.carreta = estado.campo?.viagemDaCarreta ?? null;
    this.fora = foraDoUso(estado);
    this.guardado = somar(this.negocio?.paiol ?? {});
    this.cestoCheio = somar(this.cesto);
    this.cabeNoCesto = tamanhoDoCesto(estado);
    this.cabeNoPaiol = estado.negocio ? cabeNoPaiol(estado.negocio) : 0;
    this.vivos = gente.ajudantes.map((base) => ({
      funcao: base.funcao,
      base,
      equipe: daEquipe(base),
      area: this.pedacos(base.area),
      tarefa: base.tarefa,
      pedaco: base.tarefa && base.tarefa.onde !== 'galinheiro' && base.tarefa.onde !== 'porteira' && base.tarefa.onde !== 'fabrica' ? this.pedaco(base.tarefa.onde) : null,
      terminaEm: base.terminaEm,
      cursor: base.cursor,
      feito: base.feito,
    }));
    for (const vivo of this.vivos) this.reservar(vivo);
    this.fila = this.vivos.map((_, i) => i).sort((a, b) => this.vivos[a]!.terminaEm - this.vivos[b]!.terminaEm || a - b);
  }

  ate(agora: number, eventos: Evento[]): Estado {
    const parados = new Set<number>();
    this.agora = agora;
    this.eventos = eventos;
    if (this.bichos) {
      const acaba = this.proximoBicho();
      if (acaba !== Infinity) this.ultimaPronta = Math.max(this.ultimaPronta, acaba);
    }
    const sai = proximaFornada(this.industria);
    if (sai !== Infinity) this.ultimaPronta = Math.max(this.ultimaPronta, sai);
    for (;;) {
      if (!this.fila.length) break;
      const i = this.fila[0]!;
      const vivo = this.vivos[i]!;
      const t = vivo.terminaEm;
      if (t > agora) break;
      this.bichosAte(t);
      if (this.viagem && this.viagem.saiuEm + segundosDaViagem(this.estado.casa) * 1000 <= t) this.chegarCaminhonete(eventos, false);
      if (this.carreta && this.carreta.saiuEm + duracaoDaCarreta(segundosDaViagem(this.estado.casa) * 1000, this.campo!.carreta!) <= t) this.chegarCaminhonete(eventos, true);
      this.conferirGuarda(t);
      const fez = this.terminar(i, vivo, t, agora, eventos);
      this.conferirGuarda(t);
      if (fez) {
        this.alimentar(t);
        this.fabricar(t);
      }
      this.conferirGuarda(t);
      this.comecar(vivo, t);
      vivo.terminaEm = t + (vivo.tarefa ? (vivo.funcao === 'trator' ? this.duraDoTrator(vivo) : DURA) : fez && vivo.funcao === 'vender' ? SEGUNDOS_ENTRE_VENDAS * 1000 : esperaDe(vivo));
      this.descer();
      if (fez || vivo.tarefa) parados.clear();
      else parados.add(i);
      // Todos olharam e ninguém achou o que fazer, e nada por vir: daqui até `agora` é igual.
      if (parados.size >= this.vivos.length && !this.viagem && !this.carreta && t >= this.ultimaPronta && !this.vaiBotar(t) && !this.vaiChegarPedido(t)) {
        this.pular(agora);
        break;
      }
    }
    this.bichosAte(agora);
    return this.pronto();
  }

  /** O nível do trator encurta a tarefa. */
  private duraDoTrator({ base }: Vivo): number {
    const nivel = this.campo?.tratores[base.trator ?? -1] ?? 0;
    return Math.max(2000, Math.round((DURA * FOLGA_DO_TRATOR) / (FOLGA_DO_TRATOR + nivel)));
  }

  /** Quem acaba de produzir até `t`, na ordem, e já come de novo. */
  private bichosAte(t: number): void {
    for (;;) {
      const sai = proximaFornada(this.industria);
      const quando = this.bichos ? this.proximoBicho() : Infinity;
      if (Math.min(sai, quando) > t) return;
      if (sai < quando) {
        this.fabricar(sai);
        continue;
      }
      this.bichos = produzir(this.bichos!, quando, (bicho, numero) => {
        if (this.agora - quando <= RECENTE) this.eventos.push({ tipo: 'bichoDeu', bicho, numero });
      });
      this.alimentar(quando);
    }
  }

  private proximoBicho(): number {
    if (!this.bichos) return Infinity;
    const { vacas, porcos } = this.bichos;
    // O adubo também muda `bichos`, a cada canteiro: o que conta aqui é só quem comeu e quando.
    if (this.dosBichos?.vacas !== vacas || this.dosBichos.porcos !== porcos) this.dosBichos = { vacas, porcos, quando: proximoDosBichos(this.bichos) };
    return this.dosBichos.quando;
  }

  private fabricar(t: number): void {
    if (!this.industria?.fabricas.length || !this.negocio) return;
    this.conferirGuarda(t);
    const { semFazer } = this;
    if (semFazer && semFazer.industria === this.industria && semFazer.vez === this.vezDoPaiol && t < semFazer.ate) return;
    const depois = trabalharNasFabricas(this.industria, this.negocio.paiol as Record<string, number>, this.cabeNoPaiol, t, this.guarda.pedidos, (fabrica, receita, quantidade) => {
      produziu(this.producao, receita, quantidade);
      if (this.agora - t <= RECENTE) this.eventos.push({ tipo: 'fabricou', fabrica, receita, quantidade });
    }, this.ligar);
    if (depois === this.industria) {
      this.semFazer = { industria: depois, vez: this.vezDoPaiol, ate: proximaFornada(depois) };
      return;
    }
    this.industria = depois;
    this.comeram = true;
    this.mexeu();
    this.guardado = somar(this.negocio.paiol);
    const sai = proximaFornada(depois);
    if (sai !== Infinity) this.ultimaPronta = Math.max(this.ultimaPronta, sai);
  }

  private readonly ligar = (t: number): boolean => this.natureza?.ligar(t) ?? false;

  private haNasFabricas(): boolean {
    return this.negocio !== undefined && !!this.industria?.fabricas.some((f) => oQueFazer(f, this.negocio!.paiol, this.guarda.pedidos) !== null);
  }

  /** Põe na fila o que rende mais, primeiro nas que estão paradas. */
  private encherAsFilas({ base }: Vivo): number {
    if (!this.negocio || !this.industria) return 0;
    let fez = 0;
    let { fabricas } = this.industria;
    const ordem = fabricas.map((_, i) => i).sort((a, b) => Number(!!fabricas[a]!.fornada) - Number(!!fabricas[b]!.fornada) || a - b);
    for (const i of ordem) {
      if (fez >= fabricasPorTarefa(base)) break;
      const novo = oQueFazer(fabricas[i]!, this.negocio.paiol, this.guarda.pedidos);
      if (!novo) continue;
      fabricas = fabricas.with(i, comServicoNaFila(fabricas[i]!, novo));
      fez++;
    }
    if (fez) this.industria = { ...this.industria, fabricas };
    return fez;
  }

  private alimentar(t: number): void {
    if (!this.bichos || !this.negocio) return;
    this.conferirGuarda(t);
    const { vacas, porcos, pronto } = this.bichos;
    const { semComer } = this;
    if (semComer && semComer.vez === this.vezDoPaiol && semComer.vacas === vacas && semComer.porcos === porcos && semComer.pronto === pronto) return;
    const depois = alimentarBichos(this.bichos, this.negocio.paiol as Record<string, number>, t, this.guarda.pedidos, (bicho, numero, comida) => {
      if (this.agora - t <= RECENTE) this.eventos.push({ tipo: 'bichoComeu', bicho, numero, comida });
    });
    if (depois === this.bichos) {
      this.semComer = { vacas, porcos, pronto, vez: this.vezDoPaiol };
      return;
    }
    this.bichos = depois;
    this.comeram = true;
    this.mexeu();
    this.guardado = somar(this.negocio.paiol);
    this.ultimaPronta = Math.max(this.ultimaPronta, this.proximoBicho());
    this.fabricar(t); // a comida que saiu abriu lugar
  }

  private pular(agora: number): void {
    for (const vivo of this.vivos) {
      const espera = esperaDe(vivo);
      if (vivo.terminaEm <= agora) vivo.terminaEm += (Math.floor((agora - vivo.terminaEm) / espera) + 1) * espera;
    }
  }

  private vaiBotar(t: number): boolean {
    return this.galinheiro.galinhas.some((g) => (botaEm(g) ?? 0) > t);
  }

  /** Só o primeiro da fila mudou, e sempre para mais tarde. */
  private descer(): void {
    const { fila, vivos } = this;
    const i = fila[0]!;
    const hora = vivos[i]!.terminaEm;
    let pai = 0;
    for (;;) {
      let filho = pai * 2 + 1;
      if (filho >= fila.length) break;
      if (filho + 1 < fila.length && this.antes(fila[filho + 1]!, fila[filho]!)) filho++;
      const j = fila[filho]!;
      const outra = vivos[j]!.terminaEm;
      if (outra > hora || (outra === hora && j > i)) break;
      fila[pai] = j;
      pai = filho;
    }
    fila[pai] = i;
  }

  private antes(a: number, b: number): boolean {
    const d = this.vivos[a]!.terminaEm - this.vivos[b]!.terminaEm;
    return d < 0 || (d === 0 && a < b);
  }

  private grade(x: number, y: number): Grade | null {
    const chave: ChaveLote = `${x},${y}`;
    let grade = this.grades.get(chave);
    if (grade !== undefined) return grade;
    const lote = this.estado.lotes[chave];
    grade = null;
    if (lote?.dono) {
      const chao = abrirLote(lote, this.fora, x === 0 && y === 0 ? this.estado.quartos : null);
      const tipo = chao.tipo.slice();
      const pronta = chao.pronta.slice();
      this.ultimaPronta = Math.max(this.ultimaPronta, chao.ultima);
      // A árvore vale como uma planta no canto dela; os outros três quadrados ficam fora.
      const arvores = new Map<number, number>();
      this.arvores.forEach((a, n) => {
        if (Math.floor(a.x / LADO_DO_LOTE) !== x || Math.floor(a.y / LADO_DO_LOTE) !== y) return;
        const i = (a.y - y * LADO_DO_LOTE) * LADO_DO_LOTE + (a.x - x * LADO_DO_LOTE);
        arvores.set(i, n);
        tipo[i] = PLANTADO;
        pronta[i] = a.prontaEm;
        this.ultimaPronta = Math.max(this.ultimaPronta, a.prontaEm);
      });
      const quantos = new Int32Array(4 * TIPOS);
      const cedo = new Float64Array(4).fill(Infinity);
      for (let i = 0; i < tipo.length; i++) {
        const q = quartoDe(i);
        quantos[q * TIPOS + tipo[i]!]!++;
        if (tipo[i] === PLANTADO) cedo[q] = Math.min(cedo[q]!, pronta[i]!);
      }
      const molhado = this.natureza ? molhadoDoLote(this.natureza.obras, x, y) : null;
      grade = { lote, tipo, pronta, reservado: new Uint8Array(tipo.length), mexidos: new Map(), quantos, cedo, nada: new Float64Array(4), paiol: new Float64Array(4), arvores, molhado };
    }
    this.grades.set(chave, grade);
    return grade;
  }

  private pedaco(chave: ChaveQuarto): Pedaco | null {
    if (QUINTAL_PADRAO.includes(chave)) return null; // no quintal da casa ninguém trabalha
    const { x, y, q } = abrirChave(chave);
    const grade = this.grade(x, y);
    return grade && { chave, grade, indices: INDICES[q]!, q };
  }

  private pedacos(area: readonly ChaveQuarto[]): Pedaco[] {
    return (area.length ? area : AREA_DE_CASA).flatMap((chave) => this.pedaco(chave) ?? []);
  }

  private reservar({ tarefa, pedaco }: Vivo): void {
    if (tarefa && pedaco) for (const casa of tarefa.casas) pedaco.grade.reservado[pedaco.indices[casa]!] = 1;
  }

  private serve(vivo: Vivo, grade: Grade, i: number, t: number, quarto: ChaveQuarto): boolean {
    const tipo = grade.tipo[i]!;
    switch (vivo.funcao) {
      case 'limpar':
        return tipo === SUJO || tipo === LIMPO;
      case 'plantar':
        return tipo === PREPARADO;
      case 'colher':
        return tipo === PLANTADO && grade.pronta[i]! <= t && (this.folgado > 0 || this.lugarDe(this.daqui(grade, i)) > 0);
      case 'trator':
        return (tipo === LIMPO || tipo === PREPARADO || (tipo === PLANTADO && grade.pronta[i]! <= t && !grade.arvores.has(i) && (this.folgado > 0 || this.lugarDe(this.daqui(grade, i)) > 0))) && this.ligada.bonus.has(quarto);
      default:
        return false;
    }
  }

  private temServico(vivo: Vivo, grade: Grade, q: number, t: number): boolean {
    const de = q * TIPOS;
    switch (vivo.funcao) {
      case 'limpar':
        return grade.quantos[de + SUJO]! + grade.quantos[de + LIMPO]! > 0;
      case 'plantar':
        return grade.quantos[de + PREPARADO]! > 0;
      case 'trator':
        return grade.quantos[de + PREPARADO]! + grade.quantos[de + LIMPO]! > 0 || (grade.quantos[de + PLANTADO]! > 0 && grade.cedo[q]! <= t);
      default:
        return grade.quantos[de + PLANTADO]! > 0 && grade.cedo[q]! <= t;
    }
  }

  private anotarCedo(grade: Grade, q: number, t: number): void {
    let cedo = Infinity;
    let proxima = Infinity;
    for (const i of INDICES[q]!) {
      if (grade.tipo[i] !== PLANTADO) continue;
      const pronta = grade.pronta[i]!;
      cedo = Math.min(cedo, pronta);
      if (pronta > t) proxima = Math.min(proxima, pronta);
    }
    grade.cedo[q] = cedo;
    grade.nada[q] = proxima;
    grade.paiol[q] = this.vezDoPaiol;
  }

  /** O paiol mudou: o que ele guarda se refaz no começo do próximo acontecimento, nunca no meio de um. */
  private mexeu(): void {
    this.velha = true;
    if (this.lugares.size) this.lugares.clear();
    this.vezDoPaiol++;
  }

  /** Chamada no começo de cada acontecimento. */
  private conferirGuarda(t: number): void {
    if (!this.negocio || (!this.velha && t < this.guardaAte)) return;
    this.guarda = guardado(this.negocio, this.industria, this.faz, t);
    this.velha = false;
    this.lugares.clear();
    this.vezDoPaiol++;
    this.folgado = lugarPara('', this.negocio.paiol, this.cabeNoPaiol, this.guardado, this.guarda, !!this.industria?.fabricas.length);
    this.guardaAte = Infinity;
    for (const v of this.negocio.quadro) if (v.chegaEm > t) this.guardaAte = Math.min(this.guardaAte, v.chegaEm);
  }

  /** Quanto deste produto cabe, sem tomar o lugar do que falta para os pedidos. */
  private lugarDe(produto: IdProduto): number {
    if (!this.negocio) return this.lugar();
    let cabe = this.lugares.get(produto);
    if (cabe === undefined) this.lugares.set(produto, (cabe = lugarPara(produto, this.negocio.paiol, this.cabeNoPaiol, this.guardado, this.guarda, !!this.industria?.fabricas.length)));
    return cabe;
  }

  private cabemMais(produto: IdProduto, n: number): boolean {
    return this.folgado >= n || this.lugarDe(produto) >= n;
  }

  /** O que sai deste quadrado na colheita. */
  private daqui(grade: Grade, i: number): IdProduto {
    const arvore = grade.arvores.get(i);
    return arvore !== undefined ? this.arvores[arvore]!.tipo : (grade.mexidos.get(i) ?? grade.lote.quadrados[i]!).planta!.cultura;
  }

  /** O que a equipe planta ali: na própria área, a cultura dela; ajudando em outra, a da outra. */
  private culturaEm(vivo: Vivo, quarto: ChaveQuarto): IdCultura {
    return vivo.base.area.includes(quarto) ? vivo.base.cultura : (this.donos.get(quarto)?.cultura ?? vivo.base.cultura);
  }

  /** O que vai para a terra neste quadrado: em rotação, a seguinte à última do quarto. */
  private oQuePlanta(vivo: Vivo, quarto: ChaveQuarto): IdCultura {
    const lista = this.rodam?.get(quarto);
    if (lista) return proximaDaRotacao(lista, this.natureza!.ultima(quarto));
    return vivo.equipe ? this.culturaEm(vivo, quarto) : vivo.base.cultura;
  }

  private lugar(): number {
    return this.negocio ? this.cabeNoPaiol - this.guardado : this.cabeNoCesto - this.cestoCheio;
  }

  /** Escolhe o próximo trabalho. Sem salário, sem lugar ou sem semente: senta. */
  private comecar(vivo: Vivo, t: number): void {
    vivo.tarefa = null;
    vivo.pedaco = null;
    if (vivo.funcao === null) return;
    if (this.moedas >= PAGA) this.semSalarioDesde = null;
    else this.semSalarioDesde ??= t;
    if (vivo.funcao === 'vender') {
      if ((!this.viagem || this.carretaLivre()) && this.moedas >= PAGA && this.haNaPorteira(vivo, t)) vivo.tarefa = { onde: 'porteira', casas: [] };
      return;
    }
    if (this.moedas < PAGA) return;
    if (vivo.funcao === 'fabrica') {
      if (this.haNasFabricas()) vivo.tarefa = { onde: 'fabrica', casas: [] };
      return;
    }
    if (vivo.funcao === 'galinhas') {
      if (this.haNosBichos() || this.haNasGalinhas(t)) vivo.tarefa = { onde: 'galinheiro', casas: [] };
      return;
    }
    if (vivo.funcao === 'trator' && this.campo?.tratores[vivo.base.trator ?? -1] === undefined) return;
    if (!vivo.equipe) return this.procurar(vivo, vivo.area, t);

    // A equipe: colhe, planta e limpa a sua área, nesta ordem; com ela em dia, ajuda as outras.
    this.deTodas ??= this.pedacos([...this.donos.keys()]);
    for (const area of [vivo.area, this.deTodas]) {
      for (const funcao of ['colher', 'plantar', 'limpar'] as const) {
        vivo.funcao = funcao;
        this.procurar(vivo, area, t);
        if (vivo.tarefa) return;
      }
    }
  }

  /** No pomar ninguém ara nem planta; e sem moeda para a semente dali, se deixa para depois. */
  private naoPlanta(vivo: Vivo, quarto: ChaveQuarto): boolean {
    return this.donos.get(quarto)?.tipo === 'pomar' || (vivo.funcao === 'plantar' && !this.temSemente(this.oQuePlanta(vivo, quarto)));
  }

  /** O próximo pedaço de serviço da função dele nesta área. */
  private procurar(vivo: Vivo, area: readonly Pedaco[], t: number): void {
    if (vivo.funcao === 'colher' && this.lugar() <= 0) return;
    const { equipe } = vivo;
    // Com rotação na fazenda, a cultura muda de um quarto para outro: confere um por um.
    if (vivo.funcao === 'plantar' && !equipe && !this.rodam && !this.temSemente(vivo.base.cultura)) return;
    const total = area.length * NO_QUARTO;
    if (!total) return;
    let posicao = vivo.cursor % total;
    for (let vistos = 0; vistos < total; ) {
      const pedaco = area[Math.floor(posicao / NO_QUARTO)]!;
      const { grade, indices, q } = pedaco;
      let casa = posicao % NO_QUARTO;
      const olhado = vivo.funcao === 'colher' && grade.nada[q]! > t && grade.paiol[q] === this.vezDoPaiol;
      const semMuda = !equipe && this.rodam !== null && vivo.funcao === 'plantar' && !this.temSemente(this.oQuePlanta(vivo, pedaco.chave));
      if (olhado || semMuda || !this.temServico(vivo, grade, q, t) || (equipe && vivo.funcao !== 'colher' && this.naoPlanta(vivo, pedaco.chave))) {
        vistos += NO_QUARTO - casa;
        posicao = (posicao + NO_QUARTO - casa) % total;
        continue;
      }
      const daqui = casa;
      let casas: number[] | null = null;
      const max = vivo.funcao === 'trator' ? QUADRADOS_DO_TRATOR : casasPorTarefa(vivo.base);
      for (; casa < NO_QUARTO && (casas?.length ?? 0) < max; casa++, vistos++) {
        const i = indices[casa]!;
        if (grade.reservado[i] || !this.serve(vivo, grade, i, t, pedaco.chave)) continue;
        (casas ??= []).push(casa);
        grade.reservado[i] = 1;
      }
      posicao = (posicao - (posicao % NO_QUARTO) + casa) % total;
      if (casas) {
        vivo.tarefa = { onde: pedaco.chave, casas };
        vivo.pedaco = pedaco;
        vivo.cursor = posicao;
        return;
      }
      // Olhou o quarto todo sem achar planta pronta: não adianta olhar de novo antes da próxima.
      if (daqui === 0 && vivo.funcao === 'colher') this.anotarCedo(grade, q, t);
    }
  }

  private terminar(quem: number, vivo: Vivo, t: number, agora: number, eventos: Evento[]): boolean {
    const { tarefa } = vivo;
    if (!tarefa) return false;
    let fez = 0;
    let quadrados: EnderecoQuadrado[] | undefined;
    if (tarefa.onde === 'porteira') fez = this.despachar(vivo, t, eventos, agora - t <= RECENTE);
    else if (tarefa.onde === 'galinheiro') fez = this.recolherDosBichos() + this.cuidarDasGalinhas(t);
    else if (tarefa.onde === 'fabrica') fez = this.encherAsFilas(vivo);
    else if (vivo.pedaco) {
      const { grade, indices, q } = vivo.pedaco;
      grade.nada[q] = 0;
      for (const casa of tarefa.casas) {
        const i = indices[casa]!;
        grade.reservado[i] = 0;
        // O que a equipe ia fazer se lê no chão: não precisa ficar no progresso salvo.
        if (vivo.equipe) vivo.funcao = grade.tipo[i] === PLANTADO ? 'colher' : grade.tipo[i] === PREPARADO ? 'plantar' : 'limpar';
        if (this.serve(vivo, grade, i, t, vivo.pedaco.chave) && (vivo.funcao === 'trator' ? this.passarOTrator(vivo, grade, i, t) : this.fazer(vivo, grade, i, t))) {
          fez++;
          if (agora - t <= RECENTE) (quadrados ??= []).push(quadradoDoIndice(grade.lote, i));
        }
      }
    }
    if (!fez) return false;
    this.moedas = Math.max(0, this.moedas - PAGA);
    vivo.feito += fez;
    if (agora - t <= RECENTE) {
      eventos.push({ tipo: 'ajudanteFez', ajudante: quem, funcao: vivo.funcao!, ...(quadrados && { quadrados }) });
    }
    return true;
  }

  /** O trator faz de uma vez o que der no quadrado: colhe, prepara e planta. */
  private passarOTrator(vivo: Vivo, grade: Grade, i: number, t: number): boolean {
    let fez = false;
    const como = (funcao: Ajudante['funcao']) => {
      const era = vivo.funcao;
      vivo.funcao = funcao;
      const deu = this.fazer(vivo, grade, i, t);
      vivo.funcao = era;
      return deu;
    };
    if (grade.tipo[i] === PLANTADO) fez = como('colher');
    else if (grade.tipo[i] === LIMPO) fez = como('limpar');
    if (grade.tipo[i] === PREPARADO && this.temSemente(this.oQuePlanta(vivo, vivo.pedaco!.chave))) fez = como('plantar') || fez;
    return fez;
  }

  private fazer(vivo: Vivo, grade: Grade, i: number, t: number): boolean {
    const arvore = grade.arvores.get(i);
    if (arvore !== undefined) return this.colherArvore(vivo, grade, i, arvore, t);
    const quadrado = grade.mexidos.get(i) ?? grade.lote.quadrados[i]!;
    let novo: Quadrado;
    if (vivo.funcao === 'limpar') {
      if (grade.tipo[i] === SUJO) {
        if (quadrado.tralha) this.moedas += SUCATA[quadrado.tralha.tipo];
        novo = { chao: 'limpo', tralha: null, planta: null };
      } else novo = { chao: 'preparado', tralha: null, planta: null };
    } else if (vivo.funcao === 'plantar') {
      const cultura = this.oQuePlanta(vivo, vivo.pedaco!.chave);
      const ganhas = this.sementes[cultura] ?? 0;
      if (ganhas > 0) this.sementes[cultura] = ganhas - 1;
      else {
        const custo = CULTURAS[cultura].semente;
        if (!podeSemear(this.moedas, custo, this.reserva)) return false;
        this.moedas -= custo;
      }
      const hora = comoTempoDeJogo(t);
      let { adubo } = quadrado;
      if (!adubo && vivo.base.aduba && this.bichos) {
        this.bichos = curtir(this.bichos, t);
        if (this.bichos.adubo > 0) {
          this.bichos = { ...this.bichos, adubo: this.bichos.adubo - 1 };
          adubo = COLHEITAS_ADUBADAS;
        }
      }
      const irrigada = grade.molhado?.[i] === 1 && this.natureza!.molhar(t, cultura);
      novo = { chao: 'preparado', tralha: null, planta: { cultura, plantadaEm: hora, regadaEm: hora, ...(irrigada && { irrigada: true }) }, ...(adubo && { adubo }) };
      grade.pronta[i] = prontaEm(cultura, t, t, irrigada || undefined);
      this.ultimaPronta = Math.max(this.ultimaPronta, grade.pronta[i]!);
    } else {
      const planta = quadrado.planta!;
      const { adubo } = quadrado;
      const { x, y } = quadradoDoIndice(grade.lote, i);
      const { quantidade: colhida, mel } = rendimento(this.bichos?.colmeias, planta, !!adubo, x, y);
      // Com estrada, sai uma a mais de tantas em tantas.
      const chave = vivo.pedaco!.chave;
      const forca = this.natureza?.forca(chave) ?? 0;
      const quantidade =
        colhida +
        (sobraDaEstrada(this.ligada.bonus.get(chave) ?? 0, planta.plantadaEm, x, y) ? (adubo ? 2 : 1) : 0) +
        (sobraDoSolo(forca, planta.plantadaEm, x, y) ? (adubo ? 2 : 1) : 0);
      if (!this.cabemMais(planta.cultura, quantidade)) return false;
      this.guardar(planta.cultura, quantidade);
      this.natureza?.colher(chave, planta.cultura);
      if (mel && this.bichos) this.bichos = comMel(this.bichos, mel);
      novo = { chao: 'preparado', tralha: null, planta: null, ...(adubo && adubo > 1 && { adubo: adubo - 1 }) };
    }
    const q = quartoDe(i);
    grade.quantos[q * TIPOS + grade.tipo[i]!]!--;
    grade.tipo[i] = tipoDe(novo);
    grade.quantos[q * TIPOS + grade.tipo[i]!]!++;
    if (grade.tipo[i] === PLANTADO) grade.cedo[q] = Math.min(grade.cedo[q]!, grade.pronta[i]!);
    grade.mexidos.set(i, novo);
    return true;
  }

  private colherArvore(vivo: Vivo, grade: Grade, i: number, n: number, t: number): boolean {
    const arvore = this.arvores[n]!;
    const quantidade = frutasDaArvore(arvore.tipo, this.ligada.bonus.get(vivo.pedaco!.chave) ?? 0);
    if (!this.cabemMais(arvore.tipo, quantidade)) return false;
    this.guardar(arvore.tipo, quantidade);
    const prontaEm = comoTempoDeJogo(t + DADOS_DAS_ARVORES[arvore.tipo].cada * 1000);
    this.arvores[n] = { ...arvore, prontaEm };
    this.colheuFruta = true;
    grade.pronta[i] = prontaEm;
    this.ultimaPronta = Math.max(this.ultimaPronta, prontaEm);
    grade.cedo[quartoDe(i)] = Math.min(grade.cedo[quartoDe(i)]!, prontaEm);
    return true;
  }

  private carretaLivre(): boolean {
    return !!this.campo && this.campo.carreta !== null && !this.carreta && this.ligada.passos.size > 0;
  }

  private guardar(produto: IdProduto, n: number): void {
    produziu(this.producao, produto, n);
    if (this.negocio) {
      const paiol = this.negocio.paiol as Record<string, number>;
      paiol[produto] = (paiol[produto] ?? 0) + n;
      this.guardado += n;
      this.folgado -= n;
      this.mexeu();
    } else {
      this.cesto[produto] = (this.cesto[produto] ?? 0) + n;
      this.cestoCheio += n;
    }
  }

  private haNosBichos(): boolean {
    return this.bichos !== undefined && Object.entries(this.bichos.pronto).some(([p, n]) => n > 0 && this.lugarDe(p as IdProduto) > 0);
  }

  private recolherDosBichos(): number {
    if (!this.haNosBichos()) return 0;
    const pronto: Record<string, number> = { ...this.bichos!.pronto };
    let fez = 0;
    for (const [produto, n] of Object.entries(pronto)) {
      const leva = Math.min(n, this.lugarDe(produto as IdProduto));
      if (leva <= 0) continue;
      this.guardar(produto as IdProduto, leva);
      pronto[produto] = n - leva;
      fez += leva;
    }
    this.bichos = { ...this.bichos!, pronto: pronto as Bichos['pronto'] };
    return fez;
  }

  private temSemente(cultura: IdCultura): boolean {
    if ((this.sementes[cultura] ?? 0) > 0) return true;
    const custo = CULTURAS[cultura].semente;
    return this.moedas >= custo + PAGA && podeSemear(this.moedas, custo, this.reserva);
  }

  /** A vaga do quadro cujo pedido o paiol, sozinho, já cobre. */
  private pedidoCoberto(t: number): number {
    const paiol = this.negocio?.paiol;
    return this.negocio?.quadro.findIndex((v) => v.chegaEm <= t && Object.entries(v.pedido.itens).every(([p, n]) => (paiol![p as IdProduto] ?? 0) >= n)) ?? -1;
  }

  private vaiChegarPedido(t: number): boolean {
    // Mesmo sem quem venda: pedido novo muda o que o paiol guarda, e o que se pode colher.
    return this.negocio !== undefined && this.negocio.quadro.some((v) => v.chegaEm > t);
  }

  /** O que passa do limite, menos o que é dos pedidos e das fábricas: sai primeiro do que mais sobra. Sem paiol ainda, é o cesto inteiro quando enche. */
  private sobra({ base }: Vivo): Produtos | null {
    if (!this.negocio) return this.cestoCheio && this.cestoCheio * 100 >= this.cabeNoCesto * base.vendeAcimaDe ? { ...this.cesto } : null;
    let falta = this.guardado - Math.floor((this.cabeNoPaiol * base.vendeAcimaDe) / 100);
    if (falta <= 0) return null;
    const itens: Record<string, number> = {};
    const { deQuemVende } = this.guarda;
    const livres = Object.entries(this.negocio.paiol).map(([p, n]) => [p, n - (deQuemVende[p] ?? 0)] as const).filter(([, n]) => n > 0);
    if (!livres.length) return null;
    for (const [produto, n] of livres.sort((a, b) => b[1] - a[1])) {
      const vai = Math.min(n, falta);
      if (vai > 0) itens[produto] = vai;
      falta -= vai;
    }
    return itens;
  }

  private haNaPorteira(vivo: Vivo, t: number): boolean {
    return this.pedidoCoberto(t) >= 0 || this.sobra(vivo) !== null;
  }

  /** O estado como está no meio da conta, para as contas que já existem (mercado e estoque). */
  private vista(): Estado {
    return {
      ...this.estado,
      cesto: this.cesto,
      sementes: this.sementes,
      galinheiro: this.galinheiro,
      ...(this.negocio && { negocio: this.negocio }),
      ...(this.industria && { industria: this.industria }),
      ...(this.bichos && { bichos: this.bichos }),
    };
  }

  /** Primeiro o pedido que o paiol cobre, que paga mais; senão, a venda do que passa do limite. */
  private despachar(vivo: Vivo, t: number, eventos: Evento[], avisar: boolean): number {
    // Com carreta, as vendas se dividem: uma vai na caminhonete, a outra na carreta. E quem estiver livre cobre o outro.
    const livre = this.carretaLivre();
    const naCarreta = this.viagem !== null || (livre && vivo.feito % 2 === 1);
    if (naCarreta && !livre) return 0;
    const partir = (viagem: Viagem) => {
      if (naCarreta) this.carreta = viagem;
      else this.viagem = viagem;
    };
    const qual = naCarreta ? ({ carreta: true } as const) : {};
    const agora = comoTempoDeJogo(t);
    const vaga = this.pedidoCoberto(t);
    if (vaga >= 0) {
      const { itens, experiencia, moedas: pagos } = this.negocio!.quadro[vaga]!.pedido;
      const moedas = comBonus(this.estado, pagos);
      const sem = semOsItens(this.vista(), itens);
      this.negocio = sem.negocio!;
      this.negocio = comPedidoNovo(this.vista(), vaga, agora, SEGUNDOS_ATE_NOVO_PEDIDO.entregue);
      this.guardado = somar(this.negocio.paiol);
      this.mexeu();
      partir({ saiuEm: agora, itens, moedas, experiencia, pedido: true });
      if (avisar) eventos.push({ tipo: 'entregouPedido', vaga }, { tipo: 'caminhoneteSaiu', itens, moedas, ...qual });
      return 1;
    }
    const itens = this.sobra(vivo);
    if (!itens) return 0;
    let moedas: number;
    if (this.negocio) {
      moedas = valorDaVenda(this.vista(), itens, agora);
      const sem = semOsItens(this.vista(), itens);
      this.negocio = { ...sem.negocio!, vendas: vendasDepois(this.negocio.vendas, itens, agora) };
      this.guardado = somar(this.negocio.paiol);
      this.mexeu();
      partir({ saiuEm: agora, itens, moedas, experiencia: Math.floor(moedas / MOEDAS_POR_XP) });
    } else {
      moedas = comBonus(this.estado, Object.entries(itens).reduce((s, [p, n]) => s + precoComum(p as IdProduto) * n, 0));
      this.cesto = {};
      this.cestoCheio = 0;
      partir({ saiuEm: agora, itens, moedas });
    }
    if (avisar) eventos.push({ tipo: 'caminhoneteSaiu', itens, moedas, ...qual });
    return 1;
  }

  private chegarCaminhonete(eventos: Evento[], carreta: boolean): void {
    const { itens, moedas, experiencia, pedido } = (carreta ? this.carreta : this.viagem)!;
    if (carreta) this.carreta = null;
    else this.viagem = null;
    this.moedas += moedas;
    this.industria = comFama(this.industria, itens, (quanto) => eventos.push({ tipo: 'ganhouFama', quanto }));
    eventos.push({ tipo: 'caminhoneteVoltou', itens, moedas, ...(carreta && { carreta }) });
    if (!this.negocio || experiencia === undefined) return;
    if (pedido) eventos.push({ tipo: 'pedidoPago', experiencia });
    this.negocio = comExperiencia(this.negocio, experiencia, eventos);
  }

  private racao(): 'milho' | 'alface' | null {
    const tem = (p: 'milho' | 'alface') => (this.cesto[p] ?? 0) || Math.max(0, (this.negocio?.paiol[p] ?? 0) - (this.guarda.pedidos[p] ?? 0));
    return tem('milho') ? 'milho' : tem('alface') ? 'alface' : null;
  }

  private haNasGalinhas(t: number): boolean {
    const { arrumado, galinhas } = this.galinheiro;
    if (!arrumado) return false;
    const agora = comoTempoDeJogo(t);
    if (ovosNoNinho(this, agora) > 0 && this.lugarDe('ovo') > 0) return true;
    return this.racao() !== null && galinhas.some((g) => situacaoDaGalinha(g, agora) !== 'chocando');
  }

  private tirar(produto: 'milho' | 'alface'): void {
    if (this.cesto[produto]) {
      this.cesto[produto]--;
      this.cestoCheio--;
      if (!this.cesto[produto]) delete this.cesto[produto];
      return;
    }
    const paiol = this.negocio!.paiol as Record<string, number>;
    paiol[produto]!--;
    this.guardado--;
    this.mexeu();
    if (!paiol[produto]) delete paiol[produto];
  }

  /** Recolhe o que couber e alimenta quem tem fome, até o tanto de uma tarefa. */
  private cuidarDasGalinhas(t: number): number {
    const agora = comoTempoDeJogo(t);
    let fez = 0;
    const noNinho = ovosNoNinho(this, agora);
    const colhe = Math.max(0, Math.min(noNinho, this.lugarDe('ovo')));
    let { galinhas, ovosGuardados } = this.galinheiro;
    if (colhe > 0) {
      galinhas = galinhas.map((g) => (situacaoDaGalinha(g, agora) === 'comOvo' ? COM_FOME : g));
      ovosGuardados = noNinho - colhe;
      this.guardar('ovo', colhe);
      fez += colhe;
    }
    let comidas = 0;
    for (let n = 0; n < galinhas.length && comidas < QUADRADOS_POR_TAREFA; n++) {
      const galinha = galinhas[n]!;
      if (situacaoDaGalinha(galinha, agora) === 'chocando') continue;
      const racao = this.racao();
      if (!racao) break;
      this.tirar(racao);
      ovosGuardados += ovosDa(galinha, agora);
      galinhas = galinhas.with(n, { comeu: { racao, quando: agora } });
      this.ultimaPronta = Math.max(this.ultimaPronta, t + RENDE_RACAO[racao].segundos * 1000);
      comidas++;
    }
    if (fez || comidas) this.galinheiro = { ...this.galinheiro, galinhas, ovosGuardados };
    return fez + comidas;
  }

  private pronto(): Estado {
    const lotes = { ...this.estado.lotes };
    let mudou = false;
    for (const [chave, grade] of this.grades) {
      if (!grade?.mexidos.size) continue;
      const quadrados = [...grade.lote.quadrados];
      for (const [i, q] of grade.mexidos) quadrados[i] = q;
      lotes[chave] = { ...grade.lote, quadrados };
      mudou = true;
    }
    const ajudantes = this.vivos.map(({ base, tarefa, terminaEm, cursor, feito }) => ({
      ...base,
      tarefa,
      terminaEm: comoTempoDeJogo(terminaEm),
      cursor,
      feito,
    }));
    // O que não mudou continua o mesmo objeto: o desfazer e quem redesenha comparam por ele.
    const trabalhou = ajudantes.some((a, i) => a.feito !== this.gente.ajudantes[i]!.feito);
    const { negocio, viagem, galinheiro, campo } = this;
    const carretaMudou = !!campo && this.carreta !== campo.viagemDaCarreta;
    const natureza = this.natureza?.pronto();
    return {
      ...this.estado,
      ...(natureza && { natureza }),
      ...(this.estado.gente && { gente: { ...this.gente, ajudantes } }),
      ...(this.bichos && { bichos: this.bichos }),
      ...(this.industria && { industria: this.industria }),
      lotes: mudou ? lotes : this.estado.lotes,
      moedas: this.moedas,
      viagem,
      galinheiro,
      ...(trabalhou && { cesto: this.cesto, sementes: this.sementes }),
      ...(negocio && (trabalhou || this.comeram || viagem !== this.estado.viagem || carretaMudou) && { negocio }),
      ...(campo && (this.colheuFruta || carretaMudou) && { campo: { ...campo, arvores: this.colheuFruta ? this.arvores : campo.arvores, viagemDaCarreta: this.carreta } }),
    };
  }
}


function tipoDe({ chao, tralha, planta }: Quadrado): number {
  if (tralha || chao === 'mato') return SUJO;
  if (chao === 'limpo') return LIMPO;
  return planta ? PLANTADO : PREPARADO;
}

/** A mesma conta de `crescimento.prontaEm`, sem montar a planta. */
function prontaEm(cultura: IdCultura, plantadaEm: number, regadaEm: number | null, irrigada?: true): number {
  const semRegar = plantadaEm + CULTURAS[cultura].segundos * 1000;
  if (regadaEm === null) return semRegar;
  return Math.round(semRegar - Math.max(0, semRegar - regadaEm) * (irrigada ? PRESSA_DA_IRRIGACAO : PRESSA_DA_REGA));
}
