import type {
  IdCultura,
  IdFabrica,
  IdFeito,
  IdFerramenta,
  IdMelhoria,
  MotivoDaRecusa,
  MotivoDoErroDeProgresso,
  SituacaoDoSalvamento,
} from '../contratos';

/** Todo texto que o jogador lê e que não depende de conta. Curto, em português simples. */
export const NOME_DA_FERRAMENTA: Record<IdFerramenta, string> = {
  livre: 'Mão',
  foice: 'Foice',
  enxada: 'Enxada',
  semente: 'Semente',
  regador: 'Regador',
  cesto: 'Cesto',
};

/** Para quem usa leitor de tela, e para o balão do mouse. */
export const USO_DA_FERRAMENTA: Record<IdFerramenta, string> = {
  livre: 'tocar nas coisas e mover o mapa',
  foice: 'cortar o mato e tirar a tralha',
  enxada: 'preparar a terra',
  semente: 'plantar',
  regador: 'regar',
  cesto: 'colher',
};

export const NOME_DA_CULTURA: Record<IdCultura, string> = { alface: 'Alface', cenoura: 'Cenoura', milho: 'Milho',
  tomate: 'Tomate', batata: 'Batata', feijao: 'Feijão', morango: 'Morango', abobora: 'Abóbora', trigo: 'Trigo', cana: 'Cana', cafe: 'Café' };
export const NOME_DO_FEITO: Record<IdFeito, string> = { farinha: 'Farinha', fuba: 'Fubá', queijo: 'Queijo', acucar: 'Açúcar', geleia: 'Geleia', doce: 'Doce', pao: 'Pão', bolo: 'Bolo', torrado: 'Café torrado' };
/** Provisórios: quem escolhe é o Diego. */
export const NOME_DA_FABRICA: Record<IdFabrica, string> = { moinho: 'Moinho', queijaria: 'Queijaria', engenho: 'Engenho', cozinha: 'Cozinha', forno: 'Forno', torrefacao: 'Torrefação' };
export const NOME_DA_FRUTA = { laranja: 'Laranja', banana: 'Banana' } as const;

const CASAS = ['Barraco', 'Casinha', 'Casa com varanda', 'Sobrado', 'Casarão'];
export const nomeDaCasa = (nivel: number): string => CASAS[nivel - 1] ?? `Casarão · nível ${nivel}`;
/** O que cada nível a partir do 6 põe em volta do casarão, na ordem, e o artigo para "ganha cor nova". */
export const DETALHES = [['O', 'varal'], ['A', 'horta de temperos'], ['O', 'cordão de luzes'], ['O', 'forno de barro'], ['O', 'balanço'], ['O', 'chafariz'], ['A', 'fileira de bandeirinhas'], ['A', 'casinha de passarinho'], ['O', 'banco de jardim'], ['A', 'caixa de correio']] as const;

export const NOME_DA_MELHORIA: Record<IdMelhoria, string> = {
  mao: 'Mão maior',
  cesto: 'Cesto maior',
  regador: 'Regador melhor',
};

export const RECUSAS: Record<MotivoDaRecusa, string> = {
  pausado: 'O tempo está parado. Toque em Continuar para plantar, colher e vender.',
  faltaDinheiro: 'Faltam moedas',
  cestoCheio: 'Cesto cheio. Toque em Vender.',
  cestoVazio: 'O cesto está vazio',
  caminhoneteFora: 'A caminhonete ainda não voltou',
  loteNaoVizinho: 'Este lote ainda não encosta no seu',
  loteJaComprado: 'Este lote já é seu',
  loteDeOutro: 'Este lote ainda não é seu',
  melhoriaNoMaximo: 'Já está no máximo',
  faltaQuarto: 'Complete o seu lote primeiro',
  quartoJaComprado: 'Este pedaço já é seu',
  quartoNaoVizinho: 'Este pedaço ainda não encosta no seu',
  quartoDeOutro: 'Este pedaço ainda não é seu',
  casaNoMaximo: 'A casa já está do maior tamanho',
  culturaNaoLiberada: 'Precisa de uma casa maior',
  galinheiroJaArrumado: 'O galinheiro já está arrumado',
  galinheiroBaguncado: 'Arrume o galinheiro primeiro',
  semVagaNaCasa: 'Para mais galinhas, aumente a casa',
  galinhaCheia: 'Esta galinha já comeu',
  semComidaNoCesto: 'Não há comida no cesto',
  semOvos: 'Ainda não há ovos',
  paiolCheio: 'Paiol cheio. Venda ou aumente.',
  paiolNoMaximo: 'O paiol já está no máximo',
  pedidoIndisponivel: 'Este pedido ainda não chegou',
  faltaProduto: 'Falta produto para isso',
  licencaNaoOferecida: 'Esta licença ainda não está à venda',
  semVagaDeAjudante: 'Não cabe mais ninguém por enquanto',
  lugarOcupado: 'Aqui não cabe: precisa ser terra sua e sem planta',
  semVagaDeBicho: 'Não cabe mais nenhum por enquanto',
  semAdubo: 'Acabou o adubo',
  nadaNosBichos: 'Ainda não há nada para recolher',
  semArea: 'Crie uma área primeiro',
  faltaLote: 'Precisa de mais lotes primeiro',
  semAjudanteLivre: 'Ninguém está sobrando nas áreas. Contrate, ou use Trazer para escolher quem vem.',
  semEstrada: 'O trator só chega onde há rua até a casa',
  semTratorLivre: 'Todos os tratores já têm motorista. Compre mais um na Loja.',
  semVeiculo: 'Ainda não há esse veículo',
  filaCheia: 'A fila está cheia. Tire algo ou espere.',
  semFabrica: 'Ponha uma fábrica primeiro',
  semObra: 'Essa obra não está mais aí',
  semMeta: 'Essa meta já foi trocada',
  metaNaoCumprida: 'Ainda falta um pouco para esta meta',
  metaPronta: 'Esta meta está pronta: toque em Receber',
  semNome: 'Escreva um nome para a marca',
};

export const SITUACOES: Record<SituacaoDoSalvamento, string> = {
  emDia: 'Tudo salvo',
  pendente: 'Salvando',
  falhou: 'Não deu para salvar. Tentando de novo.',
  outraAba: 'Aberto em outra aba. Esta parou de salvar.',
  desligado: 'O progresso não está sendo salvo',
};

export const ERROS_AO_TRAZER: Record<MotivoDoErroDeProgresso, string> = {
  codigoInvalido: 'Este código está incompleto ou não é do jogo. Copie tudo de novo.',
  ilegivel: 'Não deu para ler este código. Nada foi trocado.',
  versaoMaisNova: 'Este código é de uma versão mais nova do jogo. Feche o jogo, abra de novo e tente outra vez.',
  outraAba: 'O jogo está aberto em outra aba. Feche a outra e tente de novo.',
  semLugar: 'Este navegador não deixa salvar. Tente fora da janela anônima.',
};

const INTEIRO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const CURTO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, roundingMode: 'trunc' } as Intl.NumberFormatOptions);
const GRANDES = [
  [1e18, 'qui'],
  [1e15, 'qua'],
  [1e12, 'tri'],
  [1e9, 'bi'],
] as const;

/** Até 9 algarismos, inteiro: `123.456.789`. Dali em diante, `1,23 bi`, sempre arredondado para baixo. */
export function numero(n: number): string {
  for (const [tamanho, nome] of GRANDES) if (n >= tamanho) return `${CURTO.format(n / tamanho)} ${nome}`;
  return INTEIRO.format(n);
}

export function moedas(n: number): string {
  return `${numero(n)} ${n === 1 ? 'moeda' : 'moedas'}`;
}

export function faltam(n: number): string {
  return `${n === 1 ? 'Falta' : 'Faltam'} ${moedas(n)}`;
}

/** `20 s`, `1 min 30 s`, `2 h 5 min`. Arredonda para cima: nunca promete antes da hora. */
export function duracao(ms: number): string {
  const s = Math.max(1, Math.ceil(ms / 1000));
  if (s < 60) return `${s} s`;
  if (s < 3600) return juntar(Math.floor(s / 60), 'min', s % 60, 's');
  const min = Math.ceil(s / 60);
  return juntar(Math.floor(min / 60), 'h', min % 60, 'min');
}

function juntar(a: number, unidadeA: string, b: number, unidadeB: string): string {
  return b === 0 ? `${a} ${unidadeA}` : `${a} ${unidadeA} ${b} ${unidadeB}`;
}

/** Recusa por dinheiro, dizendo quando é o salário guardado que segura. */
export const faltaParaComprar = (falta: number, guardado: number): string =>
  guardado > 0 ? `${falta === 1 ? 'Falta' : 'Faltam'} ${numero(falta)}, porque ${numero(guardado)} está guardado para o salário` : faltam(falta);
