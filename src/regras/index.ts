import {
  limparNome,
  nomeOriginal,
  LOTE_DA_SEDE,
  PRODUTOS,
  chaveDoLote,
  comLote,
  comoTempoDeJogo,
  eEstrada,
  QUINTAL_PADRAO,
  loteDoQuadrado,
  loteGuardado,
  mesmoLugar,
  noQuintalDaCasa,
  quartoDoQuadrado,
  sortear,
  tempoDeJogo,
  type Acao,
  type Ajudante,
  type CriarRegras,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type Galinha,
  type Galinheiro,
  type IdCultura,
  type IdFuncao,
  type IdProduto,
  type MotivoDaRecusa,
  type Quadrado,
  type QuartosDoJogador,
  type Regras,
  type TempoDeJogo,
  type Viagem,
} from '../contratos';
import {
  casaLibera,
  vagasNoQuadro,
  DADOS_DAS_ARVORES,
  DADOS_DAS_CULTURAS,
  DADOS_DAS_FABRICAS,
  MOEDAS_NO_COMECO,
  COLHEITAS_ADUBADAS,
  MOEDAS_POR_XP,
  RENDE_RACAO,
  SEGUNDOS_ATE_NOVO_PEDIDO,
  segundosDaViagem,
  SEGUNDOS_DE_CHEGADA,
  VENDE_ACIMA_DE,
  SUCATA,
  VIZINHA_DA,
  XP_A_CADA_COLHEITAS,
} from '../dados';
import { alimentarBichos, avisosDosBichos, bichosNovos, comMel, curtir, quartoServe, rendimento, situacaoDosBichos } from './bichos';
import { executarBicho, quadradoServe } from './bichos-acoes';
import { criarCrescimento } from './crescimento';
import { SEMENTE_MAIS_BARATA, avancarGente, podeSemear, precoDaVelocidade, reservaCheia, reservado, situacaoDaGente } from './gente';
import { tratoresParados } from './equipe';
import { cotacao, fichaDaCultura } from './ficha';
import { guardadoAgora } from './guardado';
import { comBonus, precoComum, precoDeHoje, valorDaVenda, vendasDepois } from './mercado';
import { comExperiencia, culturasLiberadas, ofertaDeLicenca, situacaoDoNivel } from './niveis';
import { cabeNoPaiol, estoque, guardarNoPaiol, pegarDoPaiol, precoDoPaiol, semOsItens, situacaoDoPaiol, somar } from './paiol';
import { comPedidoNovo, comVagaNova, faltaPara, negocioNovo, pedidosNoQuadro } from './pedidos';
import { COM_FOME, botaEm, ovosDa, ovosNoNinho, situacaoDaGalinha } from './galinhas';
import {
  alcance,
  eDoJogador,
  precoDaGalinha,
  precoDaMelhoria,
  precoDoLote,
  precoDoQuarto,
  proximaCasa,
  tamanhoDoCesto,
  temOLote,
  temTodosOsQuartos,
} from './precos';
import { painelDoSetor } from './painel-do-setor';
import { podeEmPausa } from './pausa';
import { comTotais, type Producao } from './totais';
import { executarSede, podePredio, situacaoDaSede } from './sede';
import { Rascunho } from './rascunho';
import { emFatias, levarRelogio } from './relogio';
import { executarSetores, previaDaLimpeza } from './setores';
import { carretaLivre, comCaminhoneteDeVolta, comCarretaDeVolta, duracaoDaCarreta, voltaEm } from './viagem';
import { arvoreEm, comCampo, foraDoUso, frutasDaArvore, ligacao, quartoDe, ruasSoltas, sobraDaEstrada } from './campo';
import { cadeias, fichaDaReceita, situacaoDaIndustria, trabalharNasFabricas } from './industria';
import { executarIndustria, podeFabrica } from './industria-acoes';
import { executarCampo, podeArvore, previaDaEstrada, situacaoDoCampo } from './campo-acoes';
import { Caderno, acertada, alcancado, mapaColorido, previaDaObra, situacaoDaNatureza, sobraDoSolo } from './natureza';
import { avisarMetas, comMetas, executarMetas, situacaoDasMetas } from './metas';
import { executarNatureza } from './natureza-acoes';

/**
 * REGRAS E ECONOMIA. O contrato está em `src/contratos/regras.ts` e os números em `src/dados/`.
 *
 * | Arquivo | O que decide |
 * |---|---|
 * | `index.ts` | o que cada ação faz, e quando a vizinha ajuda |
 * | `crescimento.ts` | fase da planta e efeito da rega |
 * | `galinhas.ts` | quando o ovo sai e quantos há no ninho |
 * | `precos.ts` | preços, o que é do jogador, alcance da mão e tamanho do cesto |
 * | `viagem.ts` | quando a caminhonete volta com a moeda |
 * | `pedidos.ts` | o quadro de pedidos (Etapa 2) |
 * | `paiol.ts` | o que se guarda e quanto cabe (Etapa 2) |
 * | `mercado.ts` | preço que varia e procura do dia (Etapa 2) |
 * | `niveis.ts` | experiência, níveis e licenças (Etapa 2) |
 * | `industria.ts` | fábricas, fama e onde cada cadeia trava (Etapa 6) |
 * | `natureza.ts` | água, energia, força do solo e os mapas (Etapa 7) |
 * | `sede.ts` | prédios da casa que mudam de lugar |
 * | `totais.ts` | o que já se produziu e vendeu |
 * | `pausa.ts` | o que se pode fazer com o tempo parado |
 * | `relogio.ts` | jogo fechado e relógio do aparelho mudado |
 */
export const criarRegras: CriarRegras = ({ gerarLote, etapa2 = false, etapa3 = false, etapa4 = false, etapa5 = false, etapa6 = false, etapa7 = false }) => {
  const oferta = (estado: Estado) => ofertaDeLicenca(estado, etapa4, etapa6);
  const crescimento = criarCrescimento(DADOS_DAS_CULTURAS);
  const duracaoDaViagem = ({ casa }: Estado): number => segundosDaViagem(casa) * 1000;
  const lote: Regras['lote'] = (estado, endereco) =>
    loteGuardado(estado, endereco) ?? gerarLote(estado.semente, endereco);

  /** Árvore e fábrica mudam o sol e o vento: o que se juntou até aqui vale pela conta de antes. */
  const comEnergiaAcertada = (antes: Estado, depois: Estado, em: number): Estado =>
    !etapa7 || depois === antes || !antes.natureza?.obras.length
      ? depois
      : { ...depois, natureza: acertada(antes, depois.natureza!, tempoDeJogo(antes.relogio, em)) };

  function executar(estado: Estado, acao: Acao, eventos: Evento[]): Estado {
    const recusar = (motivo: MotivoDaRecusa): Estado => {
      eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo });
      return estado;
    };

    switch (acao.tipo) {
      case 'pausar': // a pausa é do relógio: quem cuida é o `aplicar`
      case 'continuar':
      case 'passarTempo':
        return estado;

      case 'vender': {
        const naCarreta = !!estado.viagem;
        if (naCarreta && !carretaLivre(estado)) return recusar('caminhoneteFora');
        const agora = tempoDeJogo(estado.relogio, acao.em);
        // Só o cesto vai para a caminhonete: o que está no paiol foi guardado para não vender.
        const negocio = etapa2 ? estado.negocio : undefined;
        const itens = negocio && acao.itens ? acao.itens : estado.cesto;
        if (somar(itens) === 0) return recusar('cestoVazio');
        if (Object.entries(itens).some(([p, n]) => n > (estado.cesto[p as IdProduto] ?? 0))) return recusar('faltaProduto');
        const saiuEm = tempoDeJogo(estado.relogio, acao.em);
        if (!negocio) {
          const moedas = valorDoCesto(estado);
          eventos.push({ tipo: 'caminhoneteSaiu', itens, moedas, ...(naCarreta && { carreta: true }) });
          return comViagem({ ...estado, cesto: {} }, { saiuEm, itens, moedas }, naCarreta);
        }
        const moedas = valorDaVenda(estado, itens, agora);
        eventos.push({ tipo: 'caminhoneteSaiu', itens, moedas, ...(naCarreta && { carreta: true }) });
        const cesto = Object.fromEntries(
          Object.entries(estado.cesto).flatMap(([p, n]) => {
            const fica = n - (itens[p as IdProduto] ?? 0);
            return fica > 0 ? [[p, fica]] : [];
          }),
        );
        return comViagem(
          { ...estado, cesto, negocio: { ...negocio, vendas: vendasDepois(negocio.vendas, itens, agora) } },
          { saiuEm, itens, moedas, experiencia: Math.floor(moedas / MOEDAS_POR_XP) },
          naCarreta,
        );
      }

      case 'guardar': {
        if (!etapa2 || !estado.negocio) return recusar('pedidoIndisponivel');
        if (somar(estado.cesto) === 0) return recusar('cestoVazio');
        const guardado = guardarNoPaiol(estado);
        if (!guardado) return recusar('paiolCheio');
        eventos.push({ tipo: 'guardou', itens: guardado.itens });
        return guardado.estado;
      }

      case 'pegar': {
        if (!etapa2 || !estado.negocio) return recusar('pedidoIndisponivel');
        if (!estado.negocio.paiol[acao.produto]) return recusar('faltaProduto');
        const pego = pegarDoPaiol(estado, acao.produto, tamanhoDoCesto(estado) - somar(estado.cesto));
        if (!pego) return recusar('cestoCheio');
        eventos.push({ tipo: 'pegou', itens: pego.itens });
        return pego.estado;
      }

      case 'melhorarPaiol': {
        const { negocio } = estado;
        if (!etapa2 || !negocio) return recusar('pedidoIndisponivel');
        const custo = precoDoPaiol(negocio);
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        const nivel = negocio.nivelDoPaiol + 1;
        eventos.push({ tipo: 'melhorouPaiol', nivel, custo });
        return { ...estado, moedas: estado.moedas - custo, negocio: { ...negocio, nivelDoPaiol: nivel } };
      }

      case 'entregarPedido': {
        const agora = tempoDeJogo(estado.relogio, acao.em);
        const vaga = etapa2 ? estado.negocio?.quadro[acao.vaga] : undefined;
        if (!vaga || agora < vaga.chegaEm) return recusar('pedidoIndisponivel');
        const naCarreta = !!estado.viagem;
        if (naCarreta && !carretaLivre(estado)) return recusar('caminhoneteFora');
        const { itens, experiencia } = vaga.pedido;
        const moedas = comBonus(estado, vaga.pedido.moedas);
        if (somar(faltaPara(estado, itens)) > 0) return recusar('faltaProduto');
        eventos.push({ tipo: 'entregouPedido', vaga: acao.vaga }, { tipo: 'caminhoneteSaiu', itens, moedas, ...(naCarreta && { carreta: true }) });
        const sem = semOsItens(estado, itens);
        return comViagem({ ...sem, negocio: comPedidoNovo(sem, acao.vaga, agora, SEGUNDOS_ATE_NOVO_PEDIDO.entregue) }, { saiuEm: agora, itens, moedas, experiencia, pedido: true }, naCarreta);
      }

      case 'trocarPedido': {
        const agora = tempoDeJogo(estado.relogio, acao.em);
        const vaga = etapa2 ? estado.negocio?.quadro[acao.vaga] : undefined;
        if (!vaga || agora < vaga.chegaEm) return recusar('pedidoIndisponivel');
        eventos.push({ tipo: 'trocouPedido', vaga: acao.vaga });
        return { ...estado, negocio: comPedidoNovo(estado, acao.vaga, agora, SEGUNDOS_ATE_NOVO_PEDIDO.trocado) };
      }

      case 'comprarLicenca': {
        const { cultura } = acao;
        const ofertada = etapa2 ? oferta(estado) : null;
        if (!ofertada?.culturas.includes(cultura)) return recusar('licencaNaoOferecida');
        const { preco: custo } = ofertada;
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'comprouLicenca', cultura, custo });
        const negocio = estado.negocio!;
        return { ...estado, moedas: estado.moedas - custo, negocio: { ...negocio, licencas: [...negocio.licencas, cultura] } };
      }

      case 'comprarLicencaDeBicho': {
        const { bicho } = acao;
        const ofertada = etapa4 ? oferta(estado) : null;
        if (ofertada?.bicho !== bicho) return recusar('licencaNaoOferecida');
        const custo = ofertada.precoDoBicho!;
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        const bichos = estado.bichos ?? bichosNovos(tempoDeJogo(estado.relogio, acao.em));
        eventos.push({ tipo: 'comprouLicencaDeBicho', bicho, custo });
        return { ...estado, moedas: estado.moedas - custo, bichos: { ...bichos, licencas: [...bichos.licencas, bicho] } };
      }

      case 'porLugar':
      case 'porColmeia':
      case 'venderLugar':
      case 'venderColmeia':
      case 'comprarBicho':
      case 'reservarRacao':
      case 'recolherDosBichos':
      case 'deixarAdubar':
        return etapa4 ? executarBicho(estado, acao, eventos, recusar) : recusar('licencaNaoOferecida');

      case 'criarSetor':
      case 'mudarSetor':
      case 'ajudanteNoSetor':
      case 'abrirEstrada':
      case 'tirarEstrada':
      case 'comprarTrator':
      case 'melhorarTrator':
      case 'comprarCarreta':
      case 'melhorarCarreta':
      case 'melhorarLugar':
      case 'porOutroLugar':
      case 'melhorarEsterqueira':
        return etapa5 ? executarCampo(estado, acao, eventos, recusar) : recusar('licencaNaoOferecida');

      case 'plantarArvore':
      case 'arrancarArvore':
        return etapa5 ? comEnergiaAcertada(estado, executarCampo(estado, acao, eventos, recusar), acao.em) : recusar('licencaNaoOferecida');

      case 'porFabrica':
      case 'venderFabrica':
        return etapa6 ? comEnergiaAcertada(estado, executarIndustria(estado, acao, eventos, recusar), acao.em) : recusar('licencaNaoOferecida');

      case 'receberMeta':
      case 'trocarMeta':
        return etapa7 ? executarMetas(estado, acao, tempoDeJogo(estado.relogio, acao.em), eventos, recusar) : recusar('licencaNaoOferecida');

      case 'porObra':
      case 'venderObra':
      case 'melhorarObra':
      case 'mudarRotacao':
        return etapa7 ? executarNatureza(estado, acao, tempoDeJogo(estado.relogio, acao.em), eventos, recusar) : recusar('licencaNaoOferecida');

      case 'melhorarFabrica':
      case 'fazerNaFabrica':
      case 'tirarDaFila':
      case 'reservarFabrica':
      case 'porMarca':
        return etapa6 ? executarIndustria(estado, acao, eventos, recusar) : recusar('licencaNaoOferecida');

      case 'juntarSetores':
      case 'apagarSetores':
      case 'arrumarSetores':
      case 'mandarParaSetor':
      case 'pararTodos':
      case 'repartirPessoas':
      case 'arrancarPlantas':
        return etapa5 ? executarSetores(estado, acao, eventos, recusar) : recusar('licencaNaoOferecida');

      case 'mudarPredio':
        return etapa5 ? executarSede(estado, acao, eventos, recusar) : recusar('licencaNaoOferecida');

      case 'comprarLote': {
        const custo = precoDoLote(estado, acao.lote);
        if (custo === null) {
          if (temOLote(estado, acao.lote) || mesmoLugar(acao.lote, LOTE_DA_SEDE)) return recusar('loteJaComprado');
          return recusar(temTodosOsQuartos(estado) ? 'loteNaoVizinho' : 'faltaQuarto');
        }
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'comprouLote', lote: acao.lote, custo });
        return comLote({ ...estado, moedas: estado.moedas - custo }, { ...lote(estado, acao.lote), dono: true });
      }

      case 'comprarMelhoria': {
        const { melhoria } = acao;
        const custo = precoDaMelhoria(estado, melhoria);
        if (custo === null) return recusar('melhoriaNoMaximo');
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        const nivel = estado.melhorias[melhoria] + 1;
        eventos.push({ tipo: 'comprouMelhoria', melhoria, nivel, custo });
        return { ...estado, moedas: estado.moedas - custo, melhorias: { ...estado.melhorias, [melhoria]: nivel } };
      }

      case 'comprarQuarto': {
        const { quarto } = acao;
        const custo = precoDoQuarto(estado, quarto);
        if (custo === null) return recusar(estado.quartos[quarto] ? 'quartoJaComprado' : 'quartoNaoVizinho');
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'comprouQuarto', quarto, custo });
        const quartos = estado.quartos.map((tem, q) => tem || q === quarto) as unknown as QuartosDoJogador;
        return { ...estado, moedas: estado.moedas - custo, quartos };
      }

      case 'melhorarCasa': {
        const proxima = proximaCasa(estado);
        if (!proxima) return recusar('casaNoMaximo');
        const { nivel, preco: custo } = proxima;
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        eventos.push({ tipo: 'melhorouCasa', nivel, custo });
        const maior = { ...estado, moedas: estado.moedas - custo, casa: nivel };
        // O sobrado traz mais um pedido ao quadro.
        return maior.negocio && maior.negocio.quadro.length < vagasNoQuadro(nivel) ? { ...maior, negocio: comVagaNova(maior, tempoDeJogo(estado.relogio, acao.em), SEGUNDOS_ATE_NOVO_PEDIDO.entregue) } : maior;
      }

      case 'renomear': {
        const gente = estado.gente;
        const atual = gente?.ajudantes[acao.ajudante];
        if (!gente || !atual) return estado;
        const limpo = limparNome(acao.nome);
        const nome = limpo === nomeOriginal(estado.semente, acao.ajudante) ? '' : limpo;
        if (nome === (atual.nome ?? '')) return estado;
        const { nome: _velho, ...resto } = atual;
        return { ...estado, gente: { ...gente, ajudantes: gente.ajudantes.map((a, i) => (i === acao.ajudante ? (nome ? { ...resto, nome } : resto) : a)) } };
      }

      case 'contratar': {
        const situacao = etapa3 ? situacaoDaGente(estado) : null;
        const custo = situacao?.precoDoAjudante ?? null;
        if (custo === null) return recusar('semVagaDeAjudante');
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        const agora = tempoDeJogo(estado.relogio, acao.em);
        const gente = estado.gente ?? { ajudantes: [], alojamento: 0 };
        eventos.push({ tipo: 'contratou', ajudante: gente.ajudantes.length, custo });
        const novo: Ajudante = {
          funcao: null,
          cultura: 'alface',
          area: [],
          nivel: 0,
          vendeAcimaDe: VENDE_ACIMA_DE,
          tarefa: null,
          terminaEm: comoTempoDeJogo(agora + SEGUNDOS_DE_CHEGADA * 1000),
          cursor: 0,
          feito: 0,
          contratadoEm: agora,
        };
        return { ...estado, moedas: estado.moedas - custo, gente: { ...gente, ajudantes: [...gente.ajudantes, novo] } };
      }

      case 'darFuncao': {
        const { funcao, cultura, vendeAcimaDe } = acao;
        if (cultura && !culturasLiberadas(estado).includes(cultura)) return recusar('culturaNaoLiberada');
        const [parado] = funcao === 'trator' ? tratoresParados(estado) : [];
        if (funcao === 'trator' && estado.gente?.ajudantes[acao.ajudante]?.funcao !== 'trator' && parado === undefined) return recusar('semTratorLivre');
        return comAjudante(estado, acao, (a) =>
          a.funcao === funcao && (!cultura || a.cultura === cultura) && (vendeAcimaDe === undefined || a.vendeAcimaDe === vendeAcimaDe)
            ? a
            : { ...doServico(a, funcao, parado), funcao, cultura: cultura ?? a.cultura, vendeAcimaDe: vendeAcimaDe ?? a.vendeAcimaDe },
        );
      }

      case 'pintarArea':
        return comAjudante(estado, acao, ({ setor: _, ...a }) => ({ ...a, area: [...new Set(acao.area)].filter((q) => !QUINTAL_PADRAO.includes(q)) }));

      case 'melhorarAjudante': {
        const custo = precoDaVelocidade(estado, acao.ajudante);
        if (custo === null) return recusar('melhoriaNoMaximo');
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        const gente = estado.gente!;
        const quem = gente.ajudantes[acao.ajudante]!;
        const nivel = quem.nivel + 1;
        eventos.push({ tipo: 'melhorouAjudante', ajudante: acao.ajudante, nivel, custo });
        const ajudantes = gente.ajudantes.with(acao.ajudante, { ...quem, nivel });
        return { ...estado, moedas: estado.moedas - custo, gente: { ...gente, ajudantes } };
      }

      case 'melhorarAlojamento': {
        const custo = etapa3 ? situacaoDaGente(estado).precoDoAlojamento : null;
        if (custo === null) return recusar('semVagaDeAjudante');
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        const gente = estado.gente ?? { ajudantes: [], alojamento: 0 };
        const nivel = gente.alojamento + 1;
        eventos.push({ tipo: 'melhorouAlojamento', nivel, custo });
        return { ...estado, moedas: estado.moedas - custo, gente: { ...gente, alojamento: nivel } };
      }

      case 'arrumarGalinheiro':
        if (estado.galinheiro.arrumado) return recusar('galinheiroJaArrumado');
        eventos.push({ tipo: 'arrumouGalinheiro' });
        return comGalinheiro(estado, { arrumado: true, galinhas: [COM_FOME] });

      case 'comprarGalinha': {
        const custo = precoDaGalinha(estado);
        if (custo === null) return recusar(estado.galinheiro.arrumado ? 'semVagaNaCasa' : 'galinheiroBaguncado');
        if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
        const { galinhas } = estado.galinheiro;
        eventos.push({ tipo: 'comprouGalinha', galinha: galinhas.length, custo });
        return comGalinheiro({ ...estado, moedas: estado.moedas - custo }, { galinhas: [...galinhas, COM_FOME] });
      }

      case 'alimentar': {
        const { galinha: numero, racao } = acao;
        const agora = tempoDeJogo(estado.relogio, acao.em);
        const { arrumado, galinhas, ovosGuardados } = estado.galinheiro;
        if (!arrumado) return recusar('galinheiroBaguncado');
        const galinha = galinhas[numero];
        if (!galinha) return estado;
        if (situacaoDaGalinha(galinha, agora) === 'chocando') return recusar('galinhaCheia');
        const tem = (etapa2 ? estoque(estado) : estado.cesto)[racao] ?? 0;
        if (tem === 0) return recusar('semComidaNoCesto');
        eventos.push({ tipo: 'alimentou', galinha: numero, racao });
        const semRacao = etapa2 && estado.negocio
          ? semOsItens(estado, { [racao]: 1 })
          : { ...estado, cesto: { ...estado.cesto, [racao]: tem - 1 } };
        return comGalinheiro(
          semRacao,
          {
            galinhas: galinhas.with(numero, { comeu: { racao, quando: agora } }),
            ovosGuardados: ovosGuardados + ovosDa(galinha, agora),
          },
        );
      }

      case 'recolherOvos': {
        const agora = tempoDeJogo(estado.relogio, acao.em);
        const noNinho = ovosNoNinho(estado, agora);
        if (noNinho === 0) return recusar('semOvos');
        const quantidade = Math.min(noNinho, tamanhoDoCesto(estado) - somar(estado.cesto));
        if (quantidade <= 0) return recusar('cestoCheio');
        eventos.push({ tipo: 'recolheuOvos', quantidade });
        const jaBotou = (g: Galinha) => situacaoDaGalinha(g, agora) === 'comOvo';
        return comGalinheiro(
          { ...estado, cesto: { ...estado.cesto, ovo: (estado.cesto.ovo ?? 0) + quantidade } },
          {
            galinhas: estado.galinheiro.galinhas.map((g) => (jaBotou(g) ? COM_FOME : g)),
            ovosGuardados: noNinho - quantidade,
          },
        );
      }

      default: {
        const liberadas = etapa2 ? culturasLiberadas(estado) : casaLibera(estado.casa).culturas;
        const depois = trabalhar(estado, acao, crescimento.faseDaPlanta, liberadas, etapa7, eventos);
        if (!etapa2 || !depois.negocio || acao.tipo !== 'colher') return depois;
        const colhidas = eventos.reduce((n, e) => n + (e.tipo === 'colheu' ? e.quantidade : 0), 0);
        const negocio = comExperiencia(depois.negocio, pontosDaColheita(estado.relogio.ultimaHora, acao.alvos, colhidas), eventos);
        return negocio === depois.negocio ? depois : { ...depois, negocio };
      }
    }
  }

  /** Quando a casa com varanda fica pronta (ou na primeira ação de quem já a tem), os pedidos se abrem. */
  function comPedidosAbertos(estado: Estado, em: number, eventos: Evento[]): Estado {
    if (!etapa2 || estado.negocio || estado.casa < 3) return estado;
    eventos.push({ tipo: 'abriuOsPedidos' });
    return { ...estado, negocio: negocioNovo(estado, tempoDeJogo(estado.relogio, em)) };
  }

  return {
    estadoInicial(semente, em) {
      const primeiro = { ...gerarLote(semente, { x: 0, y: 0 }), dono: true };
      return {
        semente,
        relogio: { ultimaHora: em, ajuste: 0 },
        moedas: MOEDAS_NO_COMECO,
        cesto: {},
        sementes: {},
        melhorias: { mao: 0, cesto: 0, regador: 0 },
        quartos: [true, false, false, false],
        casa: 1,
        galinheiro: { arrumado: false, galinhas: [], ovosGuardados: 0 },
        viagem: null,
        lotes: { [chaveDoLote(primeiro)]: primeiro },
        sede: { quintal: [], predios: {} },
        totais: { desde: em, produzido: {}, vendido: {}, recebido: 0 },
      };
    },

    aplicar(estado, acao) {
      const eventos: Evento[] = [];
      // Em pausa o relógio não anda, e só se organiza (`pausa.ts`). O tempo parado some no ajuste ao continuar: não
      // conta nem para as horas de jogo fechado, e mexer no relógio do aparelho não rende nada.
      const parou = estado.relogio.pausadoEm;
      if (parou !== undefined) {
        if (acao.tipo === 'continuar') return { estado: { ...estado, relogio: { ultimaHora: acao.em, ajuste: parou - acao.em } }, eventos };
        if (acao.tipo === 'passarTempo' || acao.tipo === 'pausar') return { estado, eventos };
        if (!podeEmPausa(acao.tipo)) {
          eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo: 'pausado' });
          return { estado, eventos };
        }
        // Organizar vale na hora; ajudante, bicho e fábrica só começam quando o tempo voltar.
        const arrumado = executar(etapa5 ? comCampo(estado) : estado, acao, eventos);
        if (etapa7) avisarMetas(estado, arrumado, eventos);
        return { estado: arrumado, eventos };
      }
      const noHorario = { ...estado, relogio: levarRelogio(estado.relogio, acao.em) };
      const agora = tempoDeJogo(noHorario.relogio, acao.em);
      const producao: Producao = {};
      // Primeiro os ajudantes fazem o que terminou até agora; o gesto vem depois.
      const trabalhado = etapa3 || etapa4 ? avancarGente(noHorario, agora, eventos, producao, etapa7) : noHorario;
      const doGesto = eventos.length;
      const comMoeda = comCarretaDeVolta(comCaminhoneteDeVolta(comAduboPronto(trabalhado, agora), agora, duracaoDaViagem(estado), eventos), agora, duracaoDaViagem(estado), eventos);
      const depois = comFabricasTrabalhando(comBichosComendo(comPedidosAbertos(executar(etapa5 ? comCampo(comMoeda) : comMoeda, acao, eventos), acao.em, eventos), agora, eventos), agora, etapa7, eventos);
      const contado = comTotais(comAjudaDaVizinha(etapa5 ? comCampo(depois) : depois, eventos), producao, eventos, doGesto);
      if (etapa7) avisarMetas(estado, contado, eventos);
      const fim = etapa7 ? comMetas(contado, agora) : contado;
      // Pausa depois de tudo o que já venceu até agora.
      return { estado: acao.tipo === 'pausar' ? { ...fim, relogio: { ...fim.relogio, pausadoEm: agora } } : fim, eventos };
    },

    emFatias,
    lote,
    ...crescimento,
    precoDaSemente: (cultura) => DADOS_DAS_CULTURAS[cultura].semente,
    precoDeVenda: precoComum,
    cotacao,
    fichaDaCultura: (estado, cultura, agora) => fichaDaCultura(estado, cultura, agora, crescimento.prontaEm),
    valorDoCesto,
    culturasLiberadas,
    situacaoDoPaiol,
    pedidos: pedidosNoQuadro,
    precoDeHoje,
    valorDaVenda: (estado, agora, itens) => valorDaVenda(estado, itens ?? estado.cesto, agora),
    situacaoDoNivel,
    ofertaDeLicenca: oferta,
    situacaoDosBichos: (estado, agora) => (etapa4 ? situacaoDosBichos(estado, agora) : null),
    avisosDosBichos: (estado) => (etapa4 ? avisosDosBichos(estado) : []),
    serveParaBicho(estado, o, quadrado, qual) {
      if (o === 'colmeia') {
        const atual = typeof qual === 'number' ? estado.bichos?.colmeias[qual] : undefined;
        return (atual?.x === quadrado.x && atual.y === quadrado.y) || quadradoServe(estado, quadrado);
      }
      const lote = loteDoQuadrado(quadrado);
      const [x, y] = [quadrado.x - lote.x * 12, quadrado.y - lote.y * 12];
      const quarto = `${lote.x},${lote.y}:${(x < 6 ? 0 : 1) + (y < 6 ? 0 : 2)}` as `${number},${number}:${0 | 1 | 2 | 3}`;
      return quartoServe(estado, quarto, o, (q) => eDoJogador(estado, q), qual);
    },
    viagemVoltaEm: (estado) => estado.viagem && voltaEm(estado.viagem, duracaoDaViagem(estado)),
    carretaVoltaEm: (estado) => (estado.campo?.viagemDaCarreta ? voltaEm(estado.campo.viagemDaCarreta, duracaoDaCarreta(duracaoDaViagem(estado), estado.campo.carreta!)) : null),
    precoDoLote,
    precoDaMelhoria: (estado, melhoria) => precoDaMelhoria(estado, melhoria),
    alcance: (estado, ferramenta) => alcance(estado, ferramenta),
    tamanhoDoCesto,
    eDoJogador,
    precoDoQuarto,
    casaLibera,
    proximaCasa,
    precoDaGalinha,
    situacaoDaGalinha,
    botaEm,
    ovosNoNinho,
    rendeRacao: (racao) => RENDE_RACAO[racao],
    situacaoDaGente: (estado) => (etapa3 ? situacaoDaGente(estado) : null),
    precoDaVelocidade,
    reservado,
    situacaoDoCampo: (estado) => (etapa5 ? situacaoDoCampo(estado) : null),
    painelDoSetor: (estado, setor, agora) => painelDoSetor(estado, setor, agora, (cultura, plantadaEm, regadaEm, irrigada) => crescimento.prontaEm({ cultura, plantadaEm: comoTempoDeJogo(plantadaEm), regadaEm: regadaEm === null ? null : comoTempoDeJogo(regadaEm), ...(irrigada && { irrigada }) })),
    previaDaEstrada,
    previaDaLimpeza,
    ruasSoltas: (estado) => ruasSoltas(estado.campo?.estradas),
    podeArvore,
    situacaoDaIndustria: (estado) => (etapa6 ? situacaoDaIndustria(estado) : null),
    receitasDe: (fabrica) => DADOS_DAS_FABRICAS[fabrica].receitas,
    fichaDaReceita,
    cadeias: (estado) => (etapa6 && estado.negocio ? cadeias(estado) : []),
    podeFabrica,
    situacaoDaSede: (estado) => (etapa5 ? situacaoDaSede(estado) : null),
    podePredio,
    metas: (estado) => (etapa7 ? situacaoDasMetas(estado) : null),
    situacaoDaNatureza: (estado, agora) => (etapa7 ? situacaoDaNatureza(estado, agora) : null),
    previaDaObra: (estado, obra, canto, qual) => (etapa7 ? previaDaObra(estado, obra, canto, qual) : { pode: false, aproveita: 0, faz: 0, alcanca: [], repetidos: 0 }),
    irrigado: (estado, quadrado) => etapa7 && alcancado(estado.natureza?.obras, quadrado),
    forcaDoSolo: (estado, quarto) => (etapa7 ? (estado.natureza?.solo[quarto]?.forca ?? 0) : 0),
    mapaColorido: (estado, mapa) => (etapa7 ? mapaColorido(estado, mapa) : SEM_MAPA),
  };
};

const SEM_MAPA = { manchas: [], pior: null } as const;

/** Quem vai para os bichos, as vendas ou as fábricas deixa a área; quem deixa de dirigir larga o trator. */
function doServico({ setor, trator, ...a }: Ajudante, funcao: IdFuncao, parado: number | undefined): Ajudante {
  const daTerra = funcao !== 'galinhas' && funcao !== 'vender' && funcao !== 'fabrica';
  const dele = funcao === 'trator' ? (trator ?? parado) : undefined;
  return { ...a, ...(daTerra && setor !== undefined && { setor }), ...(dele !== undefined && { trator: dele }) };
}

function comAduboPronto(estado: Estado, agora: number): Estado {
  if (!estado.bichos) return estado;
  const bichos = curtir(estado.bichos, agora);
  return bichos === estado.bichos ? estado : { ...estado, bichos };
}

/** Depois de qualquer gesto: se o paiol ou o curral mudaram, quem tem fome come já. */
function comBichosComendo(estado: Estado, agora: TempoDeJogo, eventos: Evento[]): Estado {
  const { bichos, negocio } = estado;
  if (!bichos || !negocio) return estado;
  const paiol: Record<string, number> = { ...negocio.paiol };
  const depois = alimentarBichos(bichos, paiol, agora, guardadoAgora(estado, agora).pedidos, (bicho, numero, comida) => eventos.push({ tipo: 'bichoComeu', bicho, numero, comida }));
  return depois === bichos ? estado : { ...estado, bichos: depois, negocio: { ...negocio, paiol } };
}

/** O mesmo para as fábricas: o gesto pôs algo no paiol, na fila ou abriu lugar. */
function comFabricasTrabalhando(estado: Estado, agora: TempoDeJogo, etapa7: boolean, eventos: Evento[]): Estado {
  const { industria, negocio } = estado;
  if (!industria?.fabricas.length || !negocio) return estado;
  const paiol: Record<string, number> = { ...negocio.paiol };
  const caderno = etapa7 ? new Caderno(estado) : null;
  const depois = trabalharNasFabricas(
    industria,
    paiol,
    cabeNoPaiol(negocio),
    agora,
    guardadoAgora(estado, agora).pedidos,
    (fabrica, receita, quantidade) => eventos.push({ tipo: 'fabricou', fabrica, receita, quantidade }),
    caderno ? (t) => caderno.ligar(t) : undefined,
  );
  if (depois === industria) return estado;
  const natureza = caderno?.pronto();
  return { ...estado, industria: depois, negocio: { ...negocio, paiol }, ...(natureza && { natureza }) };
}

/**
 * Um ponto a cada tantas unidades, sem guardar a sobra: a conta sai de onde e quando se colheu,
 * então colher uma de cada vez ou tudo de uma vez rende o mesmo na média.
 */
function pontosDaColheita(em: number, alvos: readonly EnderecoQuadrado[], colhidas: number): number {
  const resto = sortear(em % 2147483647, alvos[0]!.x, alvos[0]!.y);
  return Math.floor(colhidas / XP_A_CADA_COLHEITAS + resto);
}

/** Muda um ajudante. Quem muda de serviço larga o que estava fazendo e recomeça na hora. */
function comAjudante(
  estado: Estado,
  { ajudante, em }: { readonly ajudante: number; readonly em: number },
  mudar: (quem: Ajudante) => Ajudante,
): Estado {
  const gente = estado.gente;
  const quem = gente?.ajudantes[ajudante];
  if (!gente || !quem) return estado;
  const mudado = mudar(quem);
  if (mudado === quem) return estado;
  const chegou = quem.contratadoEm + SEGUNDOS_DE_CHEGADA * 1000;
  const terminaEm = comoTempoDeJogo(Math.max(tempoDeJogo(estado.relogio, em), chegou));
  const ajudantes = gente.ajudantes.with(ajudante, { ...mudado, tarefa: null, cursor: 0, terminaEm });
  return { ...estado, gente: { ...gente, ajudantes } };
}

/** A viagem vai na caminhonete ou na carreta. */
const comViagem = (estado: Estado, viagem: Viagem, naCarreta: boolean): Estado =>
  naCarreta ? { ...estado, campo: { ...estado.campo!, viagemDaCarreta: viagem } } : { ...estado, viagem };

const comGalinheiro = (estado: Estado, mudou: Partial<Galinheiro>): Estado => ({
  ...estado,
  galinheiro: { ...estado.galinheiro, ...mudou },
});

type AcaoNosQuadrados = Exclude<Extract<Acao, { alvos: unknown }>, { tipo: 'abrirEstrada' | 'tirarEstrada' }>;

/** Limpar, preparar, plantar, regar e colher: um quadrado de cada vez, pulando os que não servem. */
function trabalhar(
  estado: Estado,
  acao: AcaoNosQuadrados,
  faseDaPlanta: Regras['faseDaPlanta'],
  liberadas: readonly IdCultura[],
  etapa7: boolean,
  eventos: Evento[],
): Estado {
  if (acao.tipo === 'plantar' && !liberadas.includes(acao.cultura)) {
    eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo: 'culturaNaoLiberada' });
    return estado;
  }
  const agora = tempoDeJogo(estado.relogio, acao.em);
  const rascunho = new Rascunho(estado);
  const cabe = tamanhoDoCesto(estado);
  const fora = foraDoUso(estado);
  const ligada = ligacao(estado.campo?.estradas);
  const natureza = etapa7 ? new Caderno(estado) : null;
  let arvores = estado.campo?.arvores;
  const bolsa: Bolsa = { adubo: estado.bichos?.adubo ?? 0, mel: 0, colmeias: estado.bichos?.colmeias };
  let recusa: MotivoDaRecusa | null = null;
  let emTerraDoJogador = false;

  for (const alvo of acao.alvos) {
    const quadrado = rascunho.ler(alvo);
    // No quintal da casa não se trabalha, mas a fruta da árvore que já estava lá se colhe.
    if (!quadrado && !(noQuintalDaCasa(alvo) && arvores && arvoreEm(arvores, alvo) >= 0)) continue;
    emTerraDoJogador = true;
    if (fora.has(`${alvo.x},${alvo.y}`)) {
      const n = acao.tipo === 'colher' && arvores ? arvoreEm(arvores, alvo) : -1;
      const arvore = n < 0 ? undefined : arvores![n]!;
      if (!arvore || arvore.prontaEm > agora) continue;
      const quantidade = frutasDaArvore(arvore.tipo, ligada.bonus.get(quartoDe(alvo)) ?? 0);
      if (somar(rascunho.cesto) + quantidade > cabe) {
        recusa ??= 'cestoCheio';
        continue;
      }
      rascunho.cesto[arvore.tipo] = (rascunho.cesto[arvore.tipo] ?? 0) + quantidade;
      arvores = arvores!.with(n, { ...arvore, prontaEm: comoTempoDeJogo(agora + DADOS_DAS_ARVORES[arvore.tipo].cada * 1000) });
      eventos.push({ tipo: 'colheuFruta', arvore: arvore.tipo, onde: { x: arvore.x, y: arvore.y }, quantidade });
      continue;
    }
    if (!quadrado) continue;
    const motivo = noQuadrado(rascunho, quadrado, alvo, acao, faseDaPlanta, agora, cabe, bolsa, eventos, ligada.bonus.get(quartoDe(alvo)) ?? 0, natureza);
    recusa ??= motivo;
  }

  // Mão grande na beirada pega um pedaço do vizinho: só reclama se NADA do que tocou é do jogador.
  // No quintal da casa não há o que comprar, então também não reclama.
  // Na estrada também não: ela não é de ninguém.
  if (!emTerraDoJogador && acao.alvos.some((a) => !eEstrada(a) && !noQuintalDaCasa(a))) {
    recusa = acao.alvos.some((a) => quartoDoQuadrado(a) !== null) ? 'quartoDeOutro' : 'loteDeOutro';
  }
  if (recusa) eventos.push({ tipo: 'recusou', acao: acao.tipo, motivo: recusa });
  const trabalhado = rascunho.pronto();
  // Só fruta não muda quadrado nenhum, e o rascunho devolveria o cesto de antes.
  const pronto = arvores === estado.campo?.arvores ? trabalhado : { ...trabalhado, cesto: rascunho.cesto, campo: { ...estado.campo!, arvores: arvores! } };
  const anotada = natureza?.pronto();
  const fim = anotada === estado.natureza ? pronto : { ...pronto, natureza: anotada! };
  const { bichos } = fim;
  if (!bichos || (bolsa.adubo === bichos.adubo && !bolsa.mel)) return fim;
  return { ...fim, bichos: comMel({ ...bichos, adubo: bolsa.adubo }, bolsa.mel) };
}

/** O que um gesto nos quadrados gasta e junta fora do cesto. */
interface Bolsa {
  adubo: number;
  mel: number;
  readonly colmeias: readonly EnderecoQuadrado[] | undefined;
}

/** Faz o trabalho num quadrado. Devolve o motivo quando o jogador precisa saber por que não deu. */
function noQuadrado(
  rascunho: Rascunho,
  quadrado: Quadrado,
  alvo: EnderecoQuadrado,
  acao: AcaoNosQuadrados,
  faseDaPlanta: Regras['faseDaPlanta'],
  agora: TempoDeJogo,
  cabeNoCesto: number,
  bolsa: Bolsa,
  eventos: Evento[],
  bonus: number,
  natureza: Caderno | null,
): MotivoDaRecusa | null {
  const { chao, tralha, planta, adubo } = quadrado;
  const terra = adubo ? { adubo } : null;

  switch (acao.tipo) {
    case 'limpar': {
      if (chao !== 'mato' && !tralha) return null;
      const moedas = tralha ? SUCATA[tralha.tipo] : 0;
      rascunho.moedas += moedas;
      rascunho.gravar(alvo, { chao: 'limpo', tralha: null, planta: null });
      eventos.push({ tipo: 'limpou', alvo, tralha: tralha?.tipo ?? null, moedas });
      return null;
    }

    case 'preparar':
      if (chao !== 'limpo' || tralha) return null;
      rascunho.gravar(alvo, { chao: 'preparado', tralha: null, planta: null, ...terra });
      eventos.push({ tipo: 'preparou', alvo });
      return null;

    case 'plantar': {
      if (chao !== 'preparado' || planta) return null;
      const { cultura } = acao;
      const ganhas = rascunho.sementes[cultura] ?? 0;
      const custo = ganhas > 0 ? 0 : DADOS_DAS_CULTURAS[cultura].semente;
      if (!podeSemear(rascunho.moedas, custo, rascunho.reserva)) return 'faltaDinheiro';
      rascunho.moedas -= custo;
      if (ganhas > 0) rascunho.sementes[cultura] = ganhas - 1;
      const irrigada = natureza !== null && alcancado(natureza.obras, alvo) && natureza.molhar(agora, cultura);
      rascunho.gravar(alvo, { chao, tralha: null, planta: irrigada ? { cultura, plantadaEm: agora, regadaEm: agora, irrigada: true } : { cultura, plantadaEm: agora, regadaEm: null }, ...terra });
      eventos.push({ tipo: 'plantou', alvo, cultura, custo });
      return null;
    }

    case 'regar':
      if (!planta || planta.regadaEm !== null || faseDaPlanta(planta, agora) === 3) return null;
      rascunho.gravar(alvo, { chao, tralha: null, planta: { ...planta, regadaEm: agora }, ...terra });
      eventos.push({ tipo: 'regou', alvo });
      return null;

    case 'colher': {
      if (!planta || faseDaPlanta(planta, agora) < 3) return null;
      const { quantidade: colhida, mel } = rendimento(bolsa.colmeias, planta, !!adubo, alvo.x, alvo.y);
      const quarto = quartoDe(alvo);
      const quantidade =
        colhida +
        (sobraDaEstrada(bonus, planta.plantadaEm, alvo.x, alvo.y) ? (adubo ? 2 : 1) : 0) +
        (sobraDoSolo(natureza?.forca(quarto) ?? 0, planta.plantadaEm, alvo.x, alvo.y) ? (adubo ? 2 : 1) : 0);
      // Ou cabe tudo ou fica na terra: nada se perde.
      if (somar(rascunho.cesto) + quantidade > cabeNoCesto) return 'cestoCheio';
      const { cultura } = planta;
      rascunho.cesto[cultura] = (rascunho.cesto[cultura] ?? 0) + quantidade;
      bolsa.mel += mel;
      rascunho.gravar(alvo, { chao, tralha: null, planta: null, ...(adubo && adubo > 1 && { adubo: adubo - 1 }) });
      natureza?.colher(quarto, cultura);
      eventos.push({ tipo: 'colheu', alvo, cultura, quantidade });
      return null;
    }

    case 'adubar':
      if (chao !== 'preparado' || adubo) return null;
      if (bolsa.adubo <= 0) return 'semAdubo';
      bolsa.adubo--;
      rascunho.gravar(alvo, { ...quadrado, adubo: COLHEITAS_ADUBADAS });
      eventos.push({ tipo: 'adubou', alvo });
      return null;
  }
}

/** Ninguém fica preso: sem semente, cesto e planta, e sem moeda nem ovo na mão ou a caminho, a vizinha dá alface. */
function comAjudaDaVizinha(estado: Estado, eventos: Evento[]): Estado {
  if (!semSaida(estado)) return estado;
  const { cultura, quantidade } = VIZINHA_DA;
  eventos.push({ tipo: 'vizinhaAjudou', cultura, quantidade });
  return { ...estado, sementes: { ...estado.sementes, [cultura]: quantidade } };
}

function semSaida(estado: Estado): boolean {
  return (
    estado.moedas < SEMENTE_MAIS_BARATA &&
    somar(estado.sementes) === 0 &&
    somar(estado.cesto) === 0 &&
    somar(estado.negocio?.paiol ?? {}) === 0 &&
    somar(estado.bichos?.pronto ?? {}) === 0 &&
    estado.viagem === null &&
    // Galinha com fome não tira ninguém do aperto. Ovo guardado ou a caminho, sim: ele vende.
    estado.galinheiro.ovosGuardados === 0 &&
    !estado.galinheiro.galinhas.some((g) => g.comeu) &&
    !Object.values(estado.lotes).some((l) => l.quadrados.some((q) => q.planta))
  );
}

function valorDoCesto(estado: Estado): number {
  const { cesto } = estado;
  return comBonus(estado, PRODUTOS.reduce((soma, p) => soma + precoComum(p) * (cesto[p] ?? 0), 0));
}
