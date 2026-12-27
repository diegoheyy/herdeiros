// node src/som/gravar.mjs sons.wav   -> todos os sons do jogo, um depois do outro, para ouvir
// Serve para conferir de ouvido quando uma receita muda. O arquivo não vai para o repositório.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { build } from 'vite';

const { output } = (
  await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry: 'src/som/receitas.ts', formats: ['iife'], name: 'SOM' } },
  })
)[0];
const navegador = await chromium.launch();
const pagina = await navegador.newPage();
await pagina.addScriptTag({ content: output[0].code });
const { roteiro, dados } = await pagina.evaluate(async () => {
  const { RECEITAS, mesa, passarinho, vento } = SOM;
  const ctx = new OfflineAudioContext(1, 44100 * 26, 44100);
  const { efeitos, fundo } = mesa(ctx, ctx.destination);
  const roteiro = [];
  const toca = (nome, t, passo) => {
    if (roteiro.at(-1)?.[1] !== nome) roteiro.push([t, nome]);
    RECEITAS[nome](ctx, efeitos, t, passo);
  };
  for (let i = 0; i < 6; i++) toca('foice', 0.3 + i * 0.2);
  for (let i = 0; i < 4; i++) toca('enxada', 2.3 + i * 0.35);
  for (let i = 0; i < 4; i++) toca('semente', 4.5 + i * 0.3);
  for (let i = 0; i < 4; i++) toca('agua', 6.5 + i * 0.3);
  for (let i = 0; i < 12; i++) toca('colher', 8.6 + i * 0.16, i);
  toca('moeda', 11.4, 5);
  toca('compra', 13);
  toca('recusa', 15);
  toca('presente', 16.2);
  toca('botao', 17.6);
  toca('botao', 17.9);
  roteiro.push([18.5, 'fundo de roça']);
  vento(ctx, fundo, 18.5);
  for (const t of [19.4, 22, 24]) passarinho(ctx, fundo, t);
  const canal = (await ctx.startRendering()).getChannelData(0);
  const pcm = Int16Array.from(canal, (v) => Math.max(-1, Math.min(1, v)) * 32767);
  let binario = '';
  const bytes = new Uint8Array(pcm.buffer);
  for (let i = 0; i < bytes.length; i += 8192) binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { roteiro, dados: btoa(binario) };
});
await navegador.close();

const som = Buffer.from(dados, 'base64');
const capa = Buffer.alloc(44);
capa.write('RIFF', 0);
capa.writeUInt32LE(36 + som.length, 4);
capa.write('WAVEfmt ', 8);
capa.writeUInt32LE(16, 16);
capa.writeUInt16LE(1, 20);
capa.writeUInt16LE(1, 22);
capa.writeUInt32LE(44100, 24);
capa.writeUInt32LE(88200, 28);
capa.writeUInt16LE(2, 32);
capa.writeUInt16LE(16, 34);
capa.write('data', 36);
capa.writeUInt32LE(som.length, 40);
writeFileSync(process.argv[2] ?? 'sons.wav', Buffer.concat([capa, som]));
for (const [t, nome] of roteiro) console.log(`${t.toFixed(1)} s  ${nome}`);
