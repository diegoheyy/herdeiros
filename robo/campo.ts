import { readFileSync } from 'node:fs';
import { lotesDoJogador, type Acao, type ChaveQuarto, type EnderecoQuadrado, type Estado } from '../src/contratos';
import { gerarLote } from '../src/mundo/gerador';
import { criarRegras } from '../src/regras';
import { FORMATO_ATUAL } from '../src/salvar';
import { desempacotar } from '../src/salvar/formato';
import { PERFIS } from './perfis';
import { jogar } from './robo';

/** `npm run robo campo`: as medidas da Etapa 5. */
const hoje = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true });
const regras = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true, etapa5: true });

/** Moedas mais o que está guardado e a caminho. */
function riqueza(e: Estado): number {
  const valor = (itens: Partial<Record<string, number>> = {}) => Object.entries(itens).reduce((s, [p, n]) => s + regras.precoDeVenda(p as never) * n!, 0);
  return e.moedas + valor(e.cesto) + valor(e.negocio?.paiol) + (e.viagem?.moedas ?? 0) + (e.campo?.viagemDaCarreta?.moedas ?? 0);
}

/** Uma estrada no alto e uma coluna no meio de cada coluna de lotes. */
export function tracado(e: Estado): EnderecoQuadrado[] {
  const lotes = lotesDoJogador(e);
  const xs = lotes.map((l) => l.x);
  const ys = lotes.map((l) => l.y);
  const alvos: EnderecoQuadrado[] = [];
  for (let x = Math.min(...xs) * 12; x < (Math.max(...xs) + 1) * 12; x++) alvos.push({ x, y: 0 });
  for (let lx = Math.min(...xs); lx <= Math.max(...xs); lx++) for (let y = Math.min(...ys) * 12; y < (Math.max(...ys) + 1) * 12; y++) alvos.push({ x: lx * 12 + 6, y });
  return alvos;
}

export function medirCampo(): void {
  const salvo = desempacotar(JSON.parse(readFileSync('testes/progressos/etapa-4.json', 'utf8')), FORMATO_ATUAL);
  const em = salvo.relogio.ultimaHora - salvo.relogio.ajuste;
  let e = regras.aplicar(salvo, { tipo: 'passarTempo', em }).estado;
  const fazer = (acao: object) => {
    const res = regras.aplicar(e, { em, ...acao } as Acao);
    for (const ev of res.eventos) if (ev.tipo === 'recusou') console.log('recusou', ev.acao, ev.motivo);
    e = res.estado;
  };
  fazer({ tipo: 'abrirEstrada', alvos: tracado(e) });
  fazer({ tipo: 'comprarCarreta' });
  // Quem estava parado dirige um trator, num setor novo na terra que ninguém usa.
  const usados = new Set(e.gente!.ajudantes.flatMap((a) => (a.funcao ? a.area : [])));
  const livres = lotesDoJogador(e)
    .flatMap((l) => [0, 1, 2, 3].map((q) => `${l.x},${l.y}:${q}` as ChaveQuarto))
    .filter((q) => !usados.has(q) && !q.startsWith('0,0'));
  const tratores = e.gente!.ajudantes.filter((a) => a.funcao === null).length;
  console.log(`\nquartos sem ninguém: ${livres.length}; parados: ${tratores}`);
  for (let n = 0; n < tratores; n++) {
    const parte = Math.ceil(livres.length / tratores);
    const quartos = livres.slice(n * parte, (n + 1) * parte);
    if (!quartos.length) break;
    fazer({ tipo: 'criarSetor', setor: 'horta', quartos, cultura: 'batata' });
    fazer({ tipo: 'comprarTrator' });
    fazer({ tipo: 'ajudanteNoSetor', setor: e.campo!.setores.at(-1)!.id, funcao: 'trator', muda: 1 });
    for (let nivel = 0; nivel < 4; nivel++) fazer({ tipo: 'melhorarTrator', trator: n });
  }
  const porMinuto = (r: typeof regras, inicio: Estado) => {
    let atual = inicio;
    for (let s = 10; s <= 3600; s += 10) atual = r.aplicar(atual, { tipo: 'passarTempo', em: em + s * 1000 }).estado;
    return { ganho: (riqueza(atual) - riqueza(inicio)) / 60, fim: atual };
  };
  const antes = porMinuto(hoje, salvo);
  const depois = porMinuto(regras, e);
  const parados = (x: Estado) => x.gente!.ajudantes.filter((a) => a.tarefa === null).length;
  const funcoes = (x: Estado) => x.gente!.ajudantes.map((a) => a.funcao ?? '-').join(' ');
  console.log(`\nFAZENDA DO JOGADOR, 1 hora sem tocar (moedas/min)\n  hoje ${antes.ganho.toFixed(0)}  com estrada, setores, ${tratores} tratores e carreta ${depois.ganho.toFixed(0)}  (${((depois.ganho / antes.ganho - 1) * 100).toFixed(0)}%, alvo 40% ou mais)`);
  console.log(`  parados no fim: ${parados(antes.fim)} e ${parados(depois.fim)}; paiol no fim ${JSON.stringify(depois.fim.negocio!.paiol).length}`);
  console.log(`  funções: ${funcoes(salvo)}\n  depois:  ${funcoes(e)}`);

  // Compras ao alcance, a cada 5 minutos por 2 horas.
  let atual = e;
  let menos = Infinity;
  for (let m = 0; m <= 120; m += 5) {
    atual = regras.aplicar(atual, { tipo: 'passarTempo', em: em + m * 60_000 }).estado;
    const c = regras.situacaoDoCampo(atual)!;
    const b = regras.situacaoDosBichos(atual, atual.relogio.ultimaHora as never)!;
    const precos = [
      c.precoDoTrator, ...c.precoDoNivelDoTrator, c.precoDoNivelDaCarreta, c.precoDaEsterqueira,
      c.precoDoNivelDoLugar.curral, c.precoDoNivelDoLugar.chiqueiro, c.precoDeOutroLugar.curral, c.precoDeOutroLugar.chiqueiro,
      b.precoDaColmeia, b.precoDoBicho.vaca, b.precoDoBicho.porco, regras.precoDaGalinha(atual), regras.proximaCasa(atual)?.preco ?? null,
    ];
    menos = Math.min(menos, precos.filter((p) => p !== null && p <= atual.moedas).length);
  }
  console.log(`  compras ao alcance, no pior momento de 2 h: ${menos} (alvo 3 ou mais)`);

  const partidas = PERFIS.map((perfil) =>
    Array.from({ length: 10 }, (_, i) => jogar({ regras, perfil, semente: 1 + i, minutos: 170, comGalinhas: true, comGente: true, comCampo: true })),
  );
  const meio = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]!;
  for (const [nome, chave, alvo] of [['primeira estrada', 'estrada', 80], ['primeiro trator', 'trator', 110]] as const) {
    console.log(`  ${nome}: ${PERFIS.map((p, i) => `${p.nome} ${(meio(partidas[i]!.map((x) => x.campo[chave] ?? Infinity)) / 60).toFixed(0)} min`).join(', ')} (alvo ${alvo}, de ${(alvo * 0.65).toFixed(0)} a ${(alvo * 1.35).toFixed(0)})`);
  }
}
