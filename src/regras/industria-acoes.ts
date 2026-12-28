import {
  CORES_DA_MARCA,
  casasDaFabrica,
  eEstrada,
  limparMarca,
  type Acao,
  type EnderecoQuadrado,
  type Estado,
  type Evento,
  type Fabrica,
  type IdFabrica,
  type Industria,
  type MotivoDaRecusa,
} from '../contratos';
import { DADOS_DAS_CULTURAS, DADOS_DAS_FABRICAS, NA_FILA, RECEITAS, SUCATA } from '../dados';
import { chaveDoQuadrado, ocupadosPorObra } from './campo';
import { reservaCheia } from './gente';
import { INDUSTRIA_NOVA, faltaSaber, precoDoNivel } from './industria';
import { produtosDoJogador } from './pedidos';
import { eDoJogador } from './precos';
import { Rascunho } from './rascunho';

export type AcaoDaIndustria = Extract<
  Acao,
  { tipo: 'porFabrica' | 'venderFabrica' | 'melhorarFabrica' | 'fazerNaFabrica' | 'tirarDaFila' | 'reservarFabrica' | 'porMarca' }
>;

/** Terra do jogador, sem estrada, bicho, árvore nem outra fábrica. Planta pode: ela sai, com a semente de volta. */
export function podeFabrica(estado: Estado, tipo: IdFabrica, canto: EnderecoQuadrado): boolean {
  const { industria } = estado;
  const fora = ocupadosPorObra(industria ? { ...estado, industria: { ...industria, fabricas: industria.fabricas.filter((f) => f.tipo !== tipo) } } : estado);
  return casasDaFabrica(canto).every((q) => eDoJogador(estado, q) && !eEstrada(q) && !fora.has(chaveDoQuadrado(q)));
}

export function executarIndustria(estado: Estado, acao: AcaoDaIndustria, eventos: Evento[], recusar: (motivo: MotivoDaRecusa) => Estado): Estado {
  const { negocio } = estado;
  if (!negocio) return recusar('pedidoIndisponivel');
  const industria = estado.industria ?? INDUSTRIA_NOVA;
  const paga = (custo: number) => estado.moedas - reservaCheia(estado) >= custo;
  const com = (mudou: Partial<Industria>, moedas = estado.moedas): Estado => ({ ...estado, moedas, industria: { ...industria, ...mudou } });
  const onde = (tipo: IdFabrica) => industria.fabricas.findIndex((f) => f.tipo === tipo);
  const trocar = (n: number, mudou: Partial<Fabrica>, moedas?: number) => com({ fabricas: industria.fabricas.with(n, { ...industria.fabricas[n]!, ...mudou }) }, moedas);

  switch (acao.tipo) {
    case 'porFabrica': {
      const { fabrica: tipo, canto } = acao;
      const n = onde(tipo);
      const atual = industria.fabricas[n];
      if (atual && atual.x === canto.x && atual.y === canto.y) return estado;
      const custo = atual ? 0 : DADOS_DAS_FABRICAS[tipo].preco;
      if (!atual && faltaSaber(tipo, produtosDoJogador(estado))) return recusar('licencaNaoOferecida');
      if (!podeFabrica(estado, tipo, canto)) return recusar('lugarOcupado');
      if (!paga(custo)) return recusar('faltaDinheiro');
      const rascunho = new Rascunho(estado);
      let moedas = estado.moedas - custo;
      for (const q of casasDaFabrica(canto)) {
        const quadrado = rascunho.ler(q)!;
        if (quadrado.planta) moedas += DADOS_DAS_CULTURAS[quadrado.planta.cultura].semente;
        if (quadrado.tralha) moedas += SUCATA[quadrado.tralha.tipo];
        rascunho.gravar(q, { chao: 'limpo', tralha: null, planta: null });
      }
      const nova: Fabrica = atual ? { ...atual, x: canto.x, y: canto.y } : { tipo, x: canto.x, y: canto.y, nivel: 0, fila: [], fornada: null, reserva: null };
      eventos.push({ tipo: 'posFabrica', fabrica: tipo, onde: { x: canto.x, y: canto.y }, custo, mudou: !!atual });
      return { ...com({ fabricas: atual ? industria.fabricas.with(n, nova) : [...industria.fabricas, nova] }, moedas), lotes: rascunho.pronto().lotes };
    }

    case 'venderFabrica': {
      const atual = industria.fabricas[onde(acao.fabrica)];
      if (!atual) return recusar('semFabrica');
      const moedas = Math.floor(DADOS_DAS_FABRICAS[atual.tipo].preco / 2);
      const paiol: Record<string, number> = { ...negocio.paiol };
      const volta = atual.fornada?.pronta ? { [atual.fornada.receita]: atual.fornada.vezes } : (atual.fornada?.usou ?? {});
      for (const [p, q] of Object.entries(volta)) paiol[p] = (paiol[p] ?? 0) + q;
      eventos.push({ tipo: 'vendeuFabrica', fabrica: atual.tipo, onde: { x: atual.x, y: atual.y }, moedas });
      return { ...com({ fabricas: industria.fabricas.filter((f) => f !== atual) }, estado.moedas + moedas), negocio: { ...negocio, paiol } };
    }

    case 'melhorarFabrica': {
      const n = onde(acao.fabrica);
      if (n < 0) return recusar('semFabrica');
      const custo = precoDoNivel(industria.fabricas[n]!);
      if (!paga(custo)) return recusar('faltaDinheiro');
      const nivel = industria.fabricas[n]!.nivel + 1;
      eventos.push({ tipo: 'melhorouFabrica', fabrica: acao.fabrica, nivel, custo });
      return trocar(n, { nivel }, estado.moedas - custo);
    }

    case 'fazerNaFabrica': {
      const { receita, vezes } = acao;
      const n = onde(RECEITAS[receita].fabrica);
      if (n < 0) return recusar('semFabrica');
      if (!Number.isInteger(vezes) || vezes < 1) return estado;
      const { fila } = industria.fabricas[n]!;
      const ultimo = fila.at(-1);
      // Pedir mais do mesmo só engorda o último da fila.
      const junta = ultimo && ultimo.receita === receita && !ultimo.auto;
      if (!junta && fila.length >= NA_FILA) return recusar('filaCheia');
      eventos.push({ tipo: 'pediuNaFabrica', receita, vezes });
      return trocar(n, { fila: junta ? fila.with(-1, { ...ultimo, vezes: ultimo.vezes + vezes }) : [...fila, { receita, vezes }] });
    }

    case 'tirarDaFila': {
      const n = onde(acao.fabrica);
      if (!industria.fabricas[n]?.fila[acao.posicao]) return estado;
      return trocar(n, { fila: industria.fabricas[n]!.fila.filter((_, i) => i !== acao.posicao) });
    }

    case 'reservarFabrica': {
      const n = onde(acao.fabrica);
      if (n < 0) return recusar('semFabrica');
      if (industria.fabricas[n]!.reserva === acao.reserva) return estado;
      return trocar(n, { reserva: acao.reserva });
    }

    case 'porMarca': {
      if (!industria.fabricas.length && !industria.marca) return recusar('semFabrica');
      const nome = limparMarca(acao.nome);
      if (!nome) return recusar('semNome');
      const marca = { nome, cor: ((acao.cor % CORES_DA_MARCA) + CORES_DA_MARCA) % CORES_DA_MARCA, desenho: acao.desenho };
      const { marca: antes } = industria;
      if (antes && antes.nome === nome && antes.cor === marca.cor && antes.desenho === marca.desenho) return estado;
      eventos.push({ tipo: 'mudouAMarca' });
      return com({ marca });
    }
  }
}
