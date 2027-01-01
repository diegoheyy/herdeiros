import {
  LADO_DO_QUARTO,
  abrirChave,
  daEquipe,
  indiceNoLote,
  quadradoDoQuarto,
  type Estado,
  type GargaloDoSetor,
  type IdCultura,
  type PainelDoSetor,
} from '../contratos';
import { DADOS_DAS_ARVORES, DADOS_DAS_CULTURAS } from '../dados';
import { bonusDoSetor, chaveDoQuadrado, foraDoUso, quartoDe } from './campo';
import { forcaDaArea } from './natureza';
import { capacidadeDaArea, equipeDaArea, servicoDaArea } from './equipe';
import { guardadoAgora, lugarPara } from './guardado';
import { cabeNoPaiol, somar } from './paiol';

/** O que a área rende por minuto, mais ou menos, quantas pessoas ela pede e o que mais a segura. */
export function painelDoSetor(estado: Estado, id: number, agora: number, prontaEm: (cultura: IdCultura, plantadaEm: number, regadaEm: number | null, irrigada?: true) => number): PainelDoSetor | null {
  const setor = estado.campo?.setores.find((s) => s.id === id);
  if (!setor) return null;
  const fora = foraDoUso(estado);
  const equipe = equipeDaArea(estado, setor, fora);
  const bonus = bonusDoSetor(estado.campo!.estradas, setor);
  let casas = 0;
  let prontas = 0;
  let vazias = 0;
  let plantadas = 0;
  for (const quarto of setor.quartos) {
    const { x, y } = abrirChave(quarto);
    const lote = estado.lotes[`${x},${y}`];
    if (!lote) continue;
    for (let i = 0; i < LADO_DO_QUARTO * LADO_DO_QUARTO; i++) {
      const onde = quadradoDoQuarto(quarto, i);
      const q = lote.quadrados[indiceNoLote(onde)]!;
      if (fora.has(chaveDoQuadrado(onde))) continue;
      casas++;
      if (q.planta) {
        plantadas++;
        if (prontaEm(q.planta.cultura, q.planta.plantadaEm, q.planta.regadaEm, q.planta.irrigada) <= agora) prontas++;
      } else if (q.chao === 'preparado') vazias++;
    }
  }
  const arvores = estado.campo!.arvores.filter((a) => setor.quartos.includes(quartoDe(a)));
  const semNinguem = !equipe.tem && !equipe.tratores.length;
  const servico = servicoDaArea(estado, setor, fora);
  const parte = Math.min(1, capacidadeDaArea(estado, setor) / Math.max(0.001, servico));
  let porMinuto = 0;
  if (setor.tipo === 'pomar') {
    for (const a of arvores) porMinuto += (parte * (DADOS_DAS_ARVORES[a.tipo].frutas * (1 + bonus / 100) * DADOS_DAS_ARVORES[a.tipo].venda)) / (DADOS_DAS_ARVORES[a.tipo].cada / 60);
  } else if (setor.tipo === 'horta') {
    const culturas = setor.rotacao ?? [setor.cultura];
    const mais = 1 + (bonus + forcaDaArea(estado, setor)) / 100;
    for (const c of culturas) porMinuto += (((parte * servico) / 2) * (DADOS_DAS_CULTURAS[c].venda * mais - DADOS_DAS_CULTURAS[c].semente)) / culturas.length;
  }

  const { negocio } = estado;
  const muito = Math.max(6, casas * 0.25);
  const semLugar = (): boolean =>
    negocio !== undefined &&
    (setor.tipo === 'pomar' ? arvores.some((a) => a.prontaEm <= agora) : prontas > muito) &&
    lugarPara(setor.tipo === 'pomar' ? (arvores[0]?.tipo ?? 'laranja') : setor.cultura, negocio.paiol, cabeNoPaiol(negocio), somar(negocio.paiol), guardadoAgora(estado, agora), !!estado.industria?.fabricas.length) <= 0;
  let gargalo: GargaloDoSetor = 'andando';
  if (setor.tipo === 'pomar' && !arvores.length) gargalo = 'semArvores';
  else if (setor.tipo !== 'pasto' && semNinguem) gargalo = 'semAjudantes';
  else if (semLugar()) gargalo = 'paiolCheio';
  else if (setor.tipo === 'horta' && vazias > muito && estado.moedas < DADOS_DAS_CULTURAS[setor.cultura].semente + 1) gargalo = 'semDinheiro';
  else if (setor.tipo !== 'pasto' && equipe.tem < equipe.precisa) gargalo = 'faltaGente';
  else if ((estado.gente?.ajudantes ?? []).some((a) => a.setor === id && a.aduba && daEquipe(a)) && (estado.bichos?.adubo ?? 0) === 0) gargalo = 'faltaAdubo';
  else if (setor.tipo !== 'pasto' && !bonus) gargalo = 'semEstrada';

  return { setor, porMinuto: Math.round(porMinuto), gargalo, equipe, bonus, casas, plantadas, prontas, vazias, arvores: arvores.length };
}
