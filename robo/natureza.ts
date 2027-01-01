import { readFileSync } from 'node:fs';
import { OBRAS, lotesDoJogador, type Acao, type Estado, type IdCultura, type IdObra } from '../src/contratos';
import { gerarLote } from '../src/mundo/gerador';
import { criarRegras } from '../src/regras';
import { FORMATO_ATUAL } from '../src/salvar';
import { desempacotar } from '../src/salvar/formato';
import { PERFIS } from './perfis';
import { riqueza } from './fabricas';
import { jogar } from './robo';

/** `npm run robo natureza`: as medidas da Etapa 7. */
const BASE = { gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true };
const regras = criarRegras({ ...BASE, etapa7: true });
const hoje = criarRegras(BASE);

const lerDele = (): Estado => desempacotar(JSON.parse(readFileSync('testes/progressos/v11-exemplo.json', 'utf8')), FORMATO_ATUAL);

function fazer(e: Estado, em: number, acoes: readonly object[]): Estado {
  return acoes.reduce<Estado>((s, acao) => {
    const r = regras.aplicar(s, { em, ...acao } as Acao);
    for (const x of r.eventos) if (x.tipo === 'recusou') console.log('recusou', JSON.stringify(acao), x.motivo);
    return r.estado;
  }, e);
}

/** Um canto livre para a obra, o mais longe de árvore e vizinho que der. */
function cantoBom(e: Estado, tipo: IdObra, candidatos: readonly { x: number; y: number }[]) {
  let melhor: { x: number; y: number } | null = null;
  let nota = -1;
  for (const c of candidatos) {
    const p = regras.previaDaObra(e, tipo, c);
    if (!p.pode) continue;
    const n = tipo === 'irrigador' ? p.alcanca.length - p.repetidos : p.aproveita;
    if (n > nota) [melhor, nota] = [c, n];
    if (tipo !== 'irrigador' && n === 1) break;
  }
  return melhor;
}

const terra = (e: Estado) => lotesDoJogador(e).filter((l) => l.x !== 0 || l.y !== 0).flatMap((l) => Array.from({ length: 144 }, (_, i) => ({ x: l.x * 12 + (i % 12), y: l.y * 12 + Math.floor(i / 12) })));

/** A fazenda dele com água, energia e rotação, comprando com o dinheiro que ela tem. */
export function comNatureza(salvo: Estado, em: number): Estado {
  let e = fazer(salvo, em, [{ tipo: 'passarTempo' }]);
  const por = (obra: IdObra, candidatos = terra(e)): boolean => {
    const oferta = regras.situacaoDaNatureza(e, em as never)!.ofertas.find((o) => o.tipo === obra);
    const canto = oferta && oferta.preco <= e.moedas - regras.reservado(e) ? cantoBom(e, obra, candidatos) : null;
    if (canto) e = fazer(e, em, [{ tipo: 'porObra', obra, canto }]);
    return !!canto;
  };
  const subir = (obra: IdObra, ate: number) => {
    for (const o of e.natureza!.obras.filter((x) => x.tipo === obra)) {
      while (e.natureza!.obras.find((x) => x.id === o.id)!.nivel < ate) {
        const s = regras.situacaoDaNatureza(e, em as never)!.obras.find((x) => x.obra.id === o.id)!;
        if (s.precoDoNivel > e.moedas - regras.reservado(e)) return;
        e = fazer(e, em, [{ tipo: 'melhorarObra', obra: o.id }]);
      }
    }
  };
  for (let i = 0; i < 4; i++) por('poco');
  por('caixa');
  por('caixa');
  subir('poco', 12);
  // Poucos e grandes: um no meio de cada lote de horta, com alcance para o lote todo. Um por quarto custa dezenas de vezes mais.
  const lotesDeHorta = new Set(e.campo!.setores.flatMap((setor) => (setor.tipo === 'horta' ? setor.quartos.map((q) => q.split(':')[0]!) : [])));
  for (const lote of lotesDeHorta) {
    const [x, y] = lote.split(',').map(Number) as [number, number];
    por('irrigador', [5, 6, 4, 7].flatMap((dy) => [5, 6, 4, 7].map((dx) => ({ x: x * 12 + dx, y: y * 12 + dy }))));
  }
  subir('irrigador', 4);
  for (let i = 0; i < 3; i++) por('catavento');
  for (let i = 0; i < 3; i++) por('placa');
  por('bateria');
  por('bateria');
  subir('catavento', 3);
  // Rotação: a cultura da horta e a liberada de preço mais perto.
  const liberadas = regras.culturasLiberadas(e);
  for (const setor of e.campo!.setores) {
    if (setor.tipo !== 'horta') continue;
    const dela = regras.precoDeVenda(setor.cultura);
    const par = liberadas.filter((c) => c !== setor.cultura).sort((a: IdCultura, b) => Math.abs(regras.precoDeVenda(a) - dela) - Math.abs(regras.precoDeVenda(b) - dela))[0]!;
    e = fazer(e, em, [{ tipo: 'mudarRotacao', setor: setor.id, culturas: [setor.cultura, par] }]);
  }
  return e;
}

function andar(r: typeof regras, inicio: Estado, em: number, de: number, ate: number): Estado {
  let e = inicio;
  for (let s = de + 20; s <= ate; s += 20) e = r.aplicar(e, { tipo: 'passarTempo', em: em + s * 1000 }).estado;
  return e;
}

function medirDele(): void {
  const salvo = lerDele();
  const em = salvo.relogio.ultimaHora - salvo.relogio.ajuste;
  const antes = fazer(salvo, em, [{ tipo: 'passarTempo' }]);

  const a = andar(hoje, antes, em, 0, 7200);
  const b = andar(regras, antes, em, 0, 7200);
  console.log(`\nFAZENDA DELE sem usar nada novo, 2 h: moedas ${a.moedas} e ${b.moedas} (${a.moedas === b.moedas && JSON.stringify(a.negocio) === JSON.stringify(b.negocio) ? 'iguais' : 'DIFERENTES'})`);

  const pronta = comNatureza(salvo, em);
  const o = pronta.natureza!.obras;
  console.log(`  obras: ${OBRAS.map((t) => `${o.filter((x) => x.tipo === t).length} ${t}`).join(', ')}; gastou ${antes.moedas - pronta.moedas}`);
  const gasto = antes.moedas - pronta.moedas;
  // A força do solo leva umas safras para subir: mede a 1a hora e a 5a.
  let sem = antes;
  let com = pronta;
  for (const [nome, de] of [['1a hora', 0], ['5a hora', 4 * 3600]] as const) {
    sem = andar(hoje, sem, em, sem === antes ? 0 : 3600, de);
    com = andar(regras, com, em, com === pronta ? 0 : 3600, de);
    const [s0, c0] = [sem, com];
    sem = andar(hoje, sem, em, de, de + 3600);
    com = andar(regras, com, em, de, de + 3600);
    const [x, y] = [(riqueza(sem) - riqueza(s0)) / 60, (riqueza(com) - riqueza(c0)) / 60];
    console.log(`  ${nome}: ${x.toFixed(0)} hoje, ${y.toFixed(0)} com tudo (${((y / x - 1) * 100).toFixed(0)}%, alvo 30% a 60%); paga-se em ${(gasto / (y - x)).toFixed(0)} min`);
  }
  const forcas = Object.values(com.natureza!.solo).map((x) => x!.forca);
  const s = regras.situacaoDaNatureza(com, com.relogio.ultimaHora as never)!;
  console.log(`  força média do solo ${(forcas.reduce((t, f) => t + f, 0) / forcas.length).toFixed(0)}%; água ${s.agua.tem}/${s.agua.cabe}, ${s.agua.porMinuto}/min (gasta ${s.agua.gastaPorMinuto}); energia ${s.energia.tem}/${s.energia.cabe}, ${s.energia.porMinuto}/min (gasta ${s.energia.gastaPorMinuto})`);
}

function medirCompras(): void {
  const salvo = lerDele();
  const em = salvo.relogio.ultimaHora - salvo.relogio.ajuste;
  let e: Estado = { ...fazer(salvo, em, [{ tipo: 'passarTempo' }]), moedas: 40_000_000 };
  e = comNatureza(e, em);
  e = { ...e, moedas: 40_000_000 };
  let menos = Infinity;
  for (let m = 0; m <= 120; m += 10) {
    e = { ...regras.aplicar(e, { tipo: 'passarTempo', em: em + m * 60_000 }).estado, moedas: 40_000_000 };
    const s = regras.situacaoDaNatureza(e, e.relogio.ultimaHora as never)!;
    const precos = [...s.ofertas.map((o) => o.preco), ...s.obras.filter((o) => o.fazDepois > o.faz).map((o) => o.precoDoNivel), ...regras.situacaoDaIndustria(e)!.fabricas.map((f) => f.precoDoNivel)];
    menos = Math.min(menos, precos.filter((p) => p <= e.moedas - regras.reservado(e)).length);
  }
  console.log(`\nDINHEIRO ALTO (40 milhões), pior momento em 2 h: ${menos} compras boas ao alcance (alvo 3 ou mais)`);
}

function medirComeco(): void {
  const meio = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]!;
  const quando = PERFIS.map((perfil) =>
    meio(Array.from({ length: 5 }, (_, i) => jogar({ regras, perfil, semente: 1 + i, minutos: 240, comGalinhas: true, comGente: true, comCampo: true, comFabricas: true, comObras: true }).obras.poco ?? Infinity)),
  );
  console.log(`\nCOMEÇANDO DO ZERO, primeiro poço: ${PERFIS.map((p, i) => `${p.nome} ${(quando[i]! / 60).toFixed(0)} min`).join(', ')} (alvo 170, de 110 a 230)`);
}

export function medirNatureza(qual: string): void {
  if (qual !== 'compras' && qual !== 'comeco') medirDele();
  if (qual !== 'dele' && qual !== 'comeco') medirCompras();
  if (qual !== 'dele' && qual !== 'compras') medirComeco();
}
