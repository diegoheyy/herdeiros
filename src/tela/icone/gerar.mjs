// node src/tela/icone/gerar.mjs  -> public/icones/*.png
// Usa a luva aprovada em arte/prova/mao/mao.js. Rodar de novo só se a luva mudar: as imagens vão no repositório.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PROVA = 'arte/prova/';
const PARTES = ['comum/cena.js', 'comum/traco.js', 'mao/mao.js'];
const navegador = await chromium.launch();
const pagina = await navegador.newPage();
for (const parte of PARTES) {
  // A prova só exporta poses com objeto na mão; aqui se quer a luva aberta, sozinha.
  const codigo = readFileSync(PROVA + parte, 'utf8').replace('g.MAO = { VER, desenha }', 'g.MAO = { VER, desenha, mao, pose }');
  await pagina.addScriptTag({ content: codigo });
}

/** `sobra`: parte da borda que o aparelho pode cortar (ícone "maskable"). */
const imagens = [
  { nome: 'icone-192', lado: 192, sobra: 0, redondo: true },
  { nome: 'icone-512', lado: 512, sobra: 0, redondo: true },
  { nome: 'icone-inteiro-512', lado: 512, sobra: 0.1, redondo: false },
  { nome: 'icone-iphone-180', lado: 180, sobra: 0.03, redondo: false },
  { nome: 'icone-aba-48', lado: 48, sobra: -0.09, redondo: true },
];
mkdirSync('public/icones', { recursive: true });
for (const imagem of imagens) {
  const dados = await pagina.evaluate(({ lado, sobra, redondo }) => {
    // Desenha grande e reduz: o traço fica limpo também no tamanho pequeno.
    const grande = document.createElement('canvas');
    grande.width = grande.height = 1024;
    const c = grande.getContext('2d', { willReadFrequently: true });
    const caneta = new Traco(c, 7);
    c.beginPath();
    c.roundRect(redondo ? 22 : 0, redondo ? 22 : 0, redondo ? 980 : 1024, redondo ? 980 : 1024, redondo ? 220 : 0);
    c.fillStyle = '#d3dab2';
    c.fill();
    c.save();
    c.clip();
    // Terra embaixo, com dois sulcos: a luva sai do canteiro.
    c.beginPath();
    c.ellipse(512, 1090, 760, 390, 0, 0, Math.PI * 2);
    c.fillStyle = '#9c7556';
    c.fill();
    c.lineWidth = 22;
    c.strokeStyle = '#4a342a';
    c.stroke();
    c.lineWidth = 15;
    c.strokeStyle = '#86624a';
    for (const y of [150, 270]) {
      c.beginPath();
      c.ellipse(512, 1090 + y, 760, 390, 0, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    }
    c.restore();
    if (redondo) {
      c.beginPath();
      c.roundRect(22, 22, 980, 980, 220);
      c.lineWidth = 30;
      c.strokeStyle = '#4a342a';
      c.stroke();
    }
    c.translate(512, 512);
    const k = 5.7 * (1 - 2 * sobra);
    c.scale(k, k);
    c.translate(8, 4);
    MAO.mao(caneta, MAO.VER.D, MAO.pose(MAO.VER.D, 'aberta'), -0.12);
    const final = document.createElement('canvas');
    final.width = final.height = lado;
    const f = final.getContext('2d');
    f.imageSmoothingQuality = 'high';
    f.drawImage(grande, 0, 0, lado, lado);
    return final.toDataURL('image/png');
  }, imagem);
  writeFileSync(`public/icones/${imagem.nome}.png`, Buffer.from(dados.split(',')[1], 'base64'));
}
await navegador.close();
