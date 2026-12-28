import { readFileSync } from 'node:fs';
import { FABRICAS, lotesDoJogador, type Acao, type ChaveQuarto, type Estado, type IdCultura, type IdFabrica, type Produtos } from '../src/contratos';
import { gerarLote } from '../src/mundo/gerador';
import { criarRegras } from '../src/regras';
import { FORMATO_ATUAL } from '../src/salvar';
import { desempacotar } from '../src/salvar/formato';
import { PERFIS } from './perfis';
import { jogar } from './robo';

/** `npm run robo fabricas terra|fazenda|comeco` (sem nada: as três): as medidas da Etapa 6. */
const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true, etapa6: true });
const COMECO = Date.UTC(2026, 0, 1);

export function riqueza(e: Estado): number {
  const valor = (itens: Produtos = {}) => Object.entries(itens).reduce((s, [p, n]) => s + regras.precoDeVenda(p as never) * n, 0);
  const nasFabricas = (e.industria?.fabricas ?? []).reduce((s, f) => s + valor(f.fornada?.usou), 0);
  return e.moedas + valor(e.cesto) + valor(e.negocio?.paiol) + (e.viagem?.moedas ?? 0) + (e.campo?.viagemDaCarreta?.moedas ?? 0) + nasFabricas;
}

/** Aplica uma lista de ações na mesma hora e reclama do que for recusado. */
export function fazerTudo(inicio: Estado, em: number, acoes: readonly object[]): Estado {
  return acoes.reduce<Estado>((e, acao) => {
    const r = regras.aplicar(e, { em, ...acao } as Acao);
    for (const x of r.eventos) if (x.tipo === 'recusou') console.log('recusou', JSON.stringify(acao), x.motivo);
    return r.estado;
  }, inicio);
}

/** Deixa rodar e soma o que as vendas pagaram, mais o que sobrou no paiol a preço comum. */
function vendido(inicio: Estado, em: number, minutos: number): number {
  let e = inicio;
  let soma = 0;
  for (let s = 10; s <= minutos * 60; s += 10) {
    const r = regras.aplicar(e, { tipo: 'passarTempo', em: em + s * 1000 });
    for (const x of r.eventos) if (x.tipo === 'caminhoneteVoltou') soma += x.moedas;
    e = r.estado;
  }
  return soma / minutos;
}

/** Dois lotes de terra, os mesmos ajudantes, com e sem as fábricas da cadeia. */
function terra(cultura: IdCultura, fabricas: readonly IdFabrica[], nivel: number): { cru: number; feito: number } {
  const base0 = regras.estadoInicial(1, COMECO);
  const preparado = (l: Estado['lotes'][`${number},${number}`]) => ({ ...l!, dono: true, quadrados: l!.quadrados.map(() => ({ chao: 'preparado', tralha: null, planta: null }) as const) });
  const base: Estado = {
    ...base0, quartos: [true, true, true, true], casa: 4, moedas: 5_000_000,
    galinheiro: { arrumado: true, galinhas: Array.from({ length: 20 }, () => ({ comeu: null })), ovosGuardados: 0 },
    lotes: { '0,0': preparado(base0.lotes['0,0']!), '1,0': preparado(gerarLote(1, { x: 1, y: 0 })), '0,1': preparado(gerarLote(1, { x: 0, y: 1 })) },
  };
  let e = fazerTudo(base, COMECO, [{ tipo: 'passarTempo' }]);
  e = { ...e, negocio: { ...e.negocio!, nivelDoPaiol: 20, licencas: ['tomate', 'batata', 'feijao', 'morango', 'abobora', 'trigo', 'cana', 'cafe'] } };
  const ajudantes = [['plantar', cultura], ['plantar', cultura], ['colher'], ['colher'], ['vender'], ['galinhas'], ['fabrica']] as const;
  e = { ...e, gente: { ajudantes: [], alojamento: 5 } };
  const area: ChaveQuarto[] = [0, 1, 2, 3].flatMap((q) => [`0,0:${q}`, `1,0:${q}`] as ChaveQuarto[]);
  ajudantes.forEach(([funcao, c], ajudante) => {
    e = fazerTudo(e, COMECO, [{ tipo: 'contratar' }, { tipo: 'darFuncao', ajudante, funcao, cultura: c, ...(funcao === 'vender' && { vendeAcimaDe: 50 }) }, { tipo: 'pintarArea', ajudante, area }]);
  });
  const com = fazerTudo(e, COMECO, fabricas.flatMap((fabrica, i) => [
    { tipo: 'porFabrica', fabrica, canto: { x: i * 3, y: 15 } },
    { tipo: 'reservarFabrica', fabrica, reserva: 0 },
    ...Array.from({ length: nivel }, () => ({ tipo: 'melhorarFabrica', fabrica })),
  ]));
  return { cru: vendido(e, COMECO, 300), feito: vendido(com, COMECO, 300) };
}

function medirTerra(): void {
  console.log('\nNA MESMA TERRA, 5 horas: moedas de venda por minuto, cru e transformado (alvo: de 40% a 90% a mais)');
  for (const [nome, cultura, fabricas] of [
    ['trigo, farinha', 'trigo', ['moinho']],
    ['milho, fubá', 'milho', ['moinho']],
    ['cana, açúcar', 'cana', ['engenho']],
    ['café, torrado', 'cafe', ['torrefacao']],
  ] as const) {
    const { cru, feito } = terra(cultura, fabricas, 4);
    console.log(`  ${nome.padEnd(18)} ${cru.toFixed(0).padStart(6)} ${feito.toFixed(0).padStart(6)}  ${((feito / cru - 1) * 100).toFixed(0)}%`);
  }
}

/** A fazenda de verdade com as fábricas que o dinheiro dela compra, e os dois parados cuidando delas. */
export function comFabricas(salvo: Estado, em: number, niveis: number): Estado {
  let e = fazerTudo(salvo, em, [{ tipo: 'passarTempo' }]);
  const cantos = lotesDoJogador(e).filter((l) => l.x !== 0 || l.y !== 0).flatMap((l) => [0, 3, 6, 9].flatMap((y) => [0, 3, 6, 9].map((x) => ({ x: l.x * 12 + x, y: l.y * 12 + y }))));
  for (const fabrica of FABRICAS) {
    const oferta = regras.situacaoDaIndustria(e)!.ofertas.find((o) => o.tipo === fabrica);
    if (!oferta || oferta.falta || oferta.preco > e.moedas - regras.reservado(e)) continue;
    const canto = cantos.find((c) => regras.podeFabrica(e, fabrica, c))!;
    e = fazerTudo(e, em, [{ tipo: 'porFabrica', fabrica, canto }, { tipo: 'reservarFabrica', fabrica, reserva: 0 }]);
  }
  for (let n = 0; n < niveis; n++) for (const f of e.industria!.fabricas) {
    const s = regras.situacaoDaIndustria(e)!.fabricas.find((x) => x.fabrica.tipo === f.tipo)!;
    if (s.precoDoNivel <= e.moedas - regras.reservado(e)) e = fazerTudo(e, em, [{ tipo: 'melhorarFabrica', fabrica: f.tipo }]);
  }
  e.gente!.ajudantes.forEach((a, ajudante) => {
    if (a.funcao === null) e = fazerTudo(e, em, [{ tipo: 'darFuncao', ajudante, funcao: 'fabrica' }]);
  });
  return e;
}

function medirFazenda(): void {
  const salvo = desempacotar(JSON.parse(readFileSync('testes/progressos/etapa-4.json', 'utf8')), FORMATO_ATUAL);
  const em = salvo.relogio.ultimaHora - salvo.relogio.ajuste;
  const antes = fazerTudo(salvo, em, [{ tipo: 'passarTempo' }]);
  const porMinuto = (inicio: Estado) => {
    let e = inicio;
    for (let s = 10; s <= 3600; s += 10) e = regras.aplicar(e, { tipo: 'passarTempo', em: em + s * 1000 }).estado;
    return { ganho: (riqueza(e) - riqueza(inicio)) / 60, fim: e };
  };
  const hoje = porMinuto(antes);
  console.log(`\nFAZENDA DO JOGADOR, 1 hora sem tocar: hoje ${hoje.ganho.toFixed(0)} moedas/min`);
  for (const niveis of [0, 2, 8]) {
    const e = comFabricas(antes, em, niveis);
    const r = porMinuto(e);
    console.log(`  com ${e.industria!.fabricas.map((f) => `${f.tipo} ${f.nivel}`).join(', ')}: ${r.ganho.toFixed(0)} (${((r.ganho / hoje.ganho - 1) * 100).toFixed(0)}%), sobram ${e.moedas}`);
    console.log(`    paiol no fim ${JSON.stringify(r.fim.negocio!.paiol)}`);
    let atual = e;
    let menos = Infinity;
    for (let m = 0; m <= 120; m += 5) {
      atual = regras.aplicar(atual, { tipo: 'passarTempo', em: em + m * 60_000 }).estado;
      const c = regras.situacaoDoCampo(atual)!;
      const b = regras.situacaoDosBichos(atual, atual.relogio.ultimaHora as never)!;
      const s = regras.situacaoDaIndustria(atual)!;
      const precos = [
        ...s.fabricas.map((f) => f.precoDoNivel), ...s.ofertas.filter((o) => !o.falta).map((o) => o.preco), c.precoDaCarreta, c.precoDaEsterqueira,
        c.precoDoNivelDoLugar.curral, c.precoDoNivelDoLugar.chiqueiro, b.precoDaColmeia, b.precoDoBicho.vaca, b.precoDoBicho.porco,
        regras.precoDaGalinha(atual), regras.proximaCasa(atual)?.preco ?? null,
      ];
      menos = Math.min(menos, precos.filter((p) => p !== null && p <= atual.moedas - regras.reservado(atual)).length);
    }
    console.log(`    compras ao alcance, no pior momento de 2 h: ${menos} (alvo 3 ou mais)`);
  }
}

function medirComeco(): void {
  const partidas = PERFIS.map((perfil) =>
    Array.from({ length: 5 }, (_, i) => jogar({ regras, perfil, semente: 1 + i, minutos: 215, comGalinhas: true, comGente: true, comBichos: process.argv.includes('bichos'), comCampo: true, comFabricas: true })),
  );
  const meio = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]!;
  console.log('\nCOMEÇANDO DO ZERO');
  for (const [nome, medir, alvo] of [
    ['primeiro trator', (p) => p.campo.trator, 110],
    ['primeira fábrica', (p) => p.fabricas.primeira, 130],
    ['cadeia de três passos', (p) => p.fabricas.cadeia, 160],
  ] as readonly [string, (p: (typeof partidas)[number][number]) => number | undefined, number][]) {
    console.log(`  ${nome}: ${PERFIS.map((p, i) => `${p.nome} ${(meio(partidas[i]!.map((x) => medir(x) ?? Infinity)) / 60).toFixed(0)} min`).join(', ')} (alvo ${alvo}, de ${(alvo * 0.65).toFixed(0)} a ${(alvo * 1.35).toFixed(0)})`);
  }
}

export function medirFabricas(qual: string): void {
  if (qual !== 'fazenda' && qual !== 'comeco') medirTerra();
  if (qual !== 'terra' && qual !== 'comeco') medirFazenda();
  if (qual !== 'terra' && qual !== 'fazenda') medirComeco();
}
