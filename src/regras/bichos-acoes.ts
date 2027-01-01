import { CRIACAO, POTENCIA } from '../dados';
import { reservaCheia } from './gente';
import {
  LADO_DO_QUARTO,
  LUGAR_DO_BICHO,
  chaveDoLote,
  indiceNoLote,
  loteDoQuadrado,
  quadradoDoQuarto,
  tempoDeJogo,
  type Acao,
  type Bichos,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type IdLugar,
  type MotivoDaRecusa,
} from '../contratos';
import {
  bichosDe,
  capacidadeDoLugar,
  devolveAColmeia,
  devolveOLugar,
  precoDaCabeca,
  precoDaColmeia,
  precoDoBicho,
  precoDoLugar,
  quartoServe,
} from './bichos';
import { ocupadosPorObra } from './campo';
import { porPotencia } from './campo-acoes';
import { limparChao } from './sede';
import { somar } from './paiol';
import { eDoJogador, tamanhoDoCesto } from './precos';

export type AcaoDosBichos = Extract<
  Acao,
  { tipo: 'porLugar' | 'porColmeia' | 'venderLugar' | 'venderColmeia' | 'comprarBicho' | 'reservarRacao' | 'recolherDosBichos' | 'deixarAdubar' }
>;

const COM_FOME = { comeu: null };

/** O que o jogador faz com os bichos. Os quadrados (colher, adubar) ficam em `index.ts`. */
export function executarBicho(
  estado: Estado,
  acao: AcaoDosBichos,
  eventos: Evento[],
  recusar: (motivo: MotivoDaRecusa) => Estado,
): Estado {
  if (acao.tipo === 'deixarAdubar') {
    const quem = estado.gente?.ajudantes[acao.ajudante];
    if (!quem || !!quem.aduba === acao.aduba) return estado;
    const ajudantes = estado.gente!.ajudantes.with(acao.ajudante, { ...quem, aduba: acao.aduba });
    return { ...estado, gente: { ...estado.gente!, ajudantes } };
  }
  const b = estado.bichos;
  if (!b) return recusar('licencaNaoOferecida');
  const com = (mudou: Partial<Bichos>, moedas = estado.moedas): Estado => ({ ...estado, moedas, bichos: { ...b, ...mudou } });

  switch (acao.tipo) {
    case 'porLugar': {
      const { lugar, quarto, outro } = acao;
      const extra = outro === undefined ? null : b.mais?.[outro];
      if (outro !== undefined && extra?.lugar !== lugar) return estado;
      const onde = extra ? extra.quarto : b.lugares[lugar];
      if (onde === quarto) return estado;
      const custo = onde ? 0 : precoDoLugar(b, lugar);
      if (custo === null) return recusar('licencaNaoOferecida');
      if (!quartoServe(estado, quarto, lugar, (q) => eDoJogador(estado, q), outro)) return recusar('lugarOcupado');
      if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
      const casas = Array.from({ length: LADO_DO_QUARTO ** 2 }, (_, i) => quadradoDoQuarto(quarto, i));
      const { lotes, moedas } = limparChao(estado, casas);
      const primeiro = onde ? {} : lugar === 'curral' ? { vacas: [COM_FOME] } : { porcos: [COM_FOME] };
      eventos.push({ tipo: 'pos', lugar, onde: casas[0]!, custo, mudou: !!onde });
      const noLugar = extra ? { mais: b.mais!.with(outro!, { ...extra, quarto }) } : { ...primeiro, lugares: { ...b.lugares, [lugar]: quarto } };
      return { ...com(noLugar, estado.moedas - custo + moedas), lotes };
    }

    case 'porColmeia': {
      const { quadrado, colmeia } = acao;
      const atual = colmeia === undefined ? null : b.colmeias[colmeia];
      if (colmeia !== undefined && !atual) return estado;
      const custo = atual ? 0 : precoDaColmeia(b, !!estado.campo);
      if (custo === null) return recusar('semVagaDeBicho');
      if (!quadradoServe(estado, quadrado)) return recusar('lugarOcupado');
      if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
      eventos.push({ tipo: 'pos', lugar: 'colmeia', onde: quadrado, custo, mudou: !!atual });
      const colmeias = atual ? b.colmeias.with(colmeia!, quadrado) : [...b.colmeias, quadrado];
      return com({ colmeias }, estado.moedas - custo);
    }

    case 'venderLugar': {
      const { lugar, outro } = acao;
      if (!b.lugares[lugar]) return estado;
      if (outro !== undefined) return venderOutro(estado, b, lugar, outro, eventos);
      // Com outro do mesmo tipo, um deles toma o lugar e os bichos ficam.
      const reserva = b.mais?.findIndex((m) => m.lugar === lugar) ?? -1;
      if (reserva >= 0) {
        const { quarto, nivel } = b.mais![reserva]!;
        const moedas = Math.floor(CRIACAO[lugar === 'curral' ? 'vaca' : 'porco'].precoDoLugar / 2);
        const mais = b.mais!.filter((_, i) => i !== reserva);
        const novo = { ...b, lugares: { ...b.lugares, [lugar]: quarto }, niveis: { ...b.niveis, [lugar]: nivel }, mais };
        const lista = lugar === 'curral' ? 'vacas' : 'porcos';
        eventos.push({ tipo: 'vendeuLugar', lugar, moedas });
        return { ...estado, moedas: estado.moedas + moedas, bichos: { ...novo, [lista]: novo[lista].slice(0, capacidadeDoLugar(novo, lugar)) } };
      }
      const moedas = devolveOLugar(b, lugar);
      const { [lugar]: _, ...lugares } = b.lugares;
      const qual = lugar === 'curral' ? 'vaca' : 'porco';
      eventos.push({ tipo: 'vendeuLugar', lugar, moedas });
      return com({ lugares, ...(qual === 'vaca' ? { vacas: [] } : { porcos: [] }), reserva: { ...b.reserva, [qual]: null } }, estado.moedas + moedas);
    }

    case 'venderColmeia': {
      if (!b.colmeias[acao.colmeia]) return estado;
      const moedas = devolveAColmeia(b);
      eventos.push({ tipo: 'vendeuLugar', lugar: 'colmeia', moedas });
      return com({ colmeias: b.colmeias.filter((_, i) => i !== acao.colmeia) }, estado.moedas + moedas);
    }

    case 'comprarBicho': {
      const custo = precoDoBicho(b, acao.bicho);
      if (custo === null) return recusar('semVagaDeBicho');
      if (estado.moedas - reservaCheia(estado) < custo) return recusar('faltaDinheiro');
      const lista = [...bichosDe(b, acao.bicho), COM_FOME];
      eventos.push({ tipo: 'comprouBicho', bicho: acao.bicho, numero: lista.length - 1, custo });
      return com(acao.bicho === 'vaca' ? { vacas: lista } : { porcos: lista }, estado.moedas - custo);
    }

    case 'reservarRacao':
      if (!b.lugares[LUGAR_DO_BICHO[acao.bicho]] || b.reserva[acao.bicho] === acao.reserva) return estado;
      return com({ reserva: { ...b.reserva, [acao.bicho]: acao.reserva } });

    case 'recolherDosBichos': {
      const agora = tempoDeJogo(estado.relogio, acao.em);
      let vaga = tamanhoDoCesto(estado) - somar(estado.cesto);
      const cesto: Record<string, number> = { ...estado.cesto };
      const pronto: Record<string, number> = { ...b.pronto };
      const itens: Record<string, number> = {};
      for (const [produto, n] of Object.entries(b.pronto)) {
        const leva = Math.min(n, vaga);
        if (leva <= 0) continue;
        itens[produto] = leva;
        cesto[produto] = (cesto[produto] ?? 0) + leva;
        pronto[produto] = n - leva;
        vaga -= leva;
      }
      if (!somar(itens)) return recusar(somar(b.pronto) ? 'cestoCheio' : 'nadaNosBichos');
      eventos.push({ tipo: 'recolheuDosBichos', itens, em: agora });
      return { ...com({ pronto: pronto as Bichos['pronto'] }), cesto };
    }
  }
}

/** Um curral ou chiqueiro a mais: volta metade do que o último custou, e metade de cada bicho que não couber nos outros. */
function venderOutro(estado: Estado, b: Bichos, lugar: IdLugar, outro: number, eventos: Evento[]): Estado {
  const { mais = [] } = b;
  if (mais[outro]?.lugar !== lugar) return estado;
  const qual = lugar === 'curral' ? 'vaca' : 'porco';
  const lista = lugar === 'curral' ? 'vacas' : 'porcos';
  const quantos = mais.filter((m) => m.lugar === lugar).length;
  let gasto = porPotencia(CRIACAO[qual].precoDoLugar * 4, quantos - 1, POTENCIA.extra);
  const novo = { ...b, mais: mais.filter((_, i) => i !== outro) };
  const cabem = capacidadeDoLugar(novo, lugar);
  for (let n = cabem; n < b[lista].length; n++) gasto += precoDaCabeca(qual, n);
  const moedas = Math.floor(gasto / 2);
  eventos.push({ tipo: 'vendeuLugar', lugar, moedas });
  return { ...estado, moedas: estado.moedas + moedas, bichos: { ...novo, [lista]: b[lista].slice(0, cabem) } };
}

/** Uma caixa de abelha vai num quadrado limpo ou preparado, sem planta e sem nada em cima. */
export function quadradoServe(estado: Estado, q: EnderecoQuadrado): boolean {
  if (!eDoJogador(estado, q) || ocupadosPorObra(estado).has(`${q.x},${q.y}`)) return false;
  const quadrado = estado.lotes[chaveDoLote(loteDoQuadrado(q))]!.quadrados[indiceNoLote(q)]!;
  return !quadrado.planta && !quadrado.tralha && quadrado.chao !== 'mato';
}
