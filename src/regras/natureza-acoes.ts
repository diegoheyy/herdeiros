import {
  CULTURAS_NA_ROTACAO,
  casasDaObra,
  type Acao,
  type Estado,
  type Evento,
  type MotivoDaRecusa,
  type Natureza,
  type Obra,
  type Setor,
} from '../contratos';
import { DADOS_DAS_CULTURAS, SUCATA } from '../dados';
import { reservaCheia } from './gente';
import { acertada, naturezaNova, obraLiberada, podeObra, rotacaoLiberada, precoDaObra, precoDoNivelDaObra, quantasHa, ritmo } from './natureza';
import { culturasLiberadas } from './niveis';
import { Rascunho } from './rascunho';

export type AcaoDaNatureza = Extract<Acao, { tipo: 'porObra' | 'venderObra' | 'melhorarObra' | 'mudarRotacao' }>;

export function executarNatureza(estado: Estado, acao: AcaoDaNatureza, t: number, eventos: Evento[], recusar: (motivo: MotivoDaRecusa) => Estado): Estado {
  const { negocio } = estado;
  if (!negocio) return recusar('pedidoIndisponivel');

  if (acao.tipo === 'mudarRotacao') return mudarRotacao(estado, acao.setor, acao.culturas, eventos, recusar);

  // A conta se acerta com o que havia antes: obra nova não vale para trás.
  const natureza = acertada(estado, estado.natureza ?? naturezaNova(t), t);
  const paga = (custo: number) => estado.moedas - reservaCheia(estado) >= custo;
  /** Com menos caixa ou bateria, o que não cabe mais se perde. */
  const com = (obras: readonly Obra[], moedas: number, resto?: Partial<Estado>): Estado => {
    const novo: Estado = { ...estado, ...resto, moedas };
    const r = ritmo({ ...novo, natureza: { ...natureza, obras } });
    const ate = (e: Natureza['agua'], cabe: number) => (e.quanto > cabe ? { ...e, quanto: cabe } : e);
    return { ...novo, natureza: { ...natureza, obras, agua: ate(natureza.agua, r.cabeAgua), energia: ate(natureza.energia, r.cabeEnergia) } };
  };
  const onde = (id: number) => natureza.obras.findIndex((o) => o.id === id);

  switch (acao.tipo) {
    case 'porObra': {
      const { obra: tipo, canto, qual } = acao;
      const n = qual === undefined ? -1 : onde(qual);
      const atual = natureza.obras[n];
      if (qual !== undefined && (!atual || atual.tipo !== tipo)) return recusar('semObra');
      if (atual && atual.x === canto.x && atual.y === canto.y) return estado;
      if (!atual && !obraLiberada(estado, tipo)) return recusar('licencaNaoOferecida');
      const custo = atual ? 0 : precoDaObra(tipo, quantasHa(natureza.obras, tipo));
      if (!podeObra(estado, tipo, canto, atual?.id)) return recusar('lugarOcupado');
      if (!paga(custo)) return recusar('faltaDinheiro');
      const rascunho = new Rascunho(estado);
      let moedas = estado.moedas - custo;
      for (const q of casasDaObra({ tipo, x: canto.x, y: canto.y })) {
        const quadrado = rascunho.ler(q)!;
        if (quadrado.planta) moedas += DADOS_DAS_CULTURAS[quadrado.planta.cultura].semente;
        if (quadrado.tralha) moedas += SUCATA[quadrado.tralha.tipo];
        rascunho.gravar(q, { chao: 'limpo', tralha: null, planta: null });
      }
      const id = atual?.id ?? natureza.obras.reduce((m, o) => Math.max(m, o.id), 0) + 1;
      const nova: Obra = atual ? { ...atual, x: canto.x, y: canto.y } : { id, tipo, x: canto.x, y: canto.y, nivel: 0 };
      eventos.push({ tipo: 'posObra', obra: tipo, id, onde: { x: canto.x, y: canto.y }, custo, mudou: !!atual });
      return com(atual ? natureza.obras.with(n, nova) : [...natureza.obras, nova], moedas, { lotes: rascunho.pronto().lotes });
    }

    case 'venderObra': {
      const atual = natureza.obras[onde(acao.obra)];
      if (!atual) return recusar('semObra');
      // Metade do que custaria comprá-la de novo agora.
      const moedas = Math.floor(precoDaObra(atual.tipo, quantasHa(natureza.obras, atual.tipo) - 1) / 2);
      eventos.push({ tipo: 'vendeuObra', obra: atual.tipo, id: atual.id, onde: { x: atual.x, y: atual.y }, moedas });
      return com(natureza.obras.filter((o) => o !== atual), estado.moedas + moedas);
    }

    case 'melhorarObra': {
      const n = onde(acao.obra);
      const atual = natureza.obras[n];
      if (!atual) return recusar('semObra');
      const custo = precoDoNivelDaObra(atual);
      if (!paga(custo)) return recusar('faltaDinheiro');
      const nivel = atual.nivel + 1;
      eventos.push({ tipo: 'melhorouObra', obra: atual.tipo, id: atual.id, nivel, custo });
      return com(natureza.obras.with(n, { ...atual, nivel }), estado.moedas - custo);
    }
  }
}

function mudarRotacao(estado: Estado, id: number, culturas: Extract<Acao, { tipo: 'mudarRotacao' }>['culturas'], eventos: Evento[], recusar: (motivo: MotivoDaRecusa) => Estado): Estado {
  const { campo } = estado;
  const setor = campo?.setores.find((s) => s.id === id);
  if (!campo || setor?.tipo !== 'horta') return recusar('semArea');
  const liberadas = culturasLiberadas(estado);
  if (culturas.length && (culturas.length < 2 || culturas.length > CULTURAS_NA_ROTACAO || new Set(culturas).size < culturas.length)) return estado;
  if (culturas.length && !rotacaoLiberada(estado)) return recusar('licencaNaoOferecida');
  if (culturas.some((c) => !liberadas.includes(c))) return recusar('culturaNaoLiberada');
  if (culturas.join() === (setor.rotacao?.join() ?? '')) return estado;
  const { rotacao: _, ...sem } = setor;
  const novo: Setor = culturas.length ? { ...sem, rotacao: [...culturas] } : sem;
  eventos.push({ tipo: 'mudouRotacao', setor: id });
  return { ...estado, campo: { ...campo, setores: campo.setores.map((s) => (s === setor ? novo : s)) } };
}
