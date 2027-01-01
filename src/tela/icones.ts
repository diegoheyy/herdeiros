import { el } from './elementos';
import type { IdCultura, IdFerramenta } from '../contratos';

/**
 * ÍCONES DA TELA
 *
 * Desenhados aqui mesmo, em SVG, com o traço e as cores de `docs/ESTILO.md`: marrom, nunca preto, cor
 * chapada e sombra do lado direito. São menores que as figuras do mapa, por isso têm menos detalhe
 * e traço proporcionalmente mais grosso.
 */
const TRACO = '#4a342a';

/** Capsulas somadas: primeiro o contorno de todas, depois o miolo. Mesma forma de `arte/prova/mao`. */
function luva(): string {
  const partes = [
    [0, 10, 3, 16, 54],
    [-12, -4, -27, -48, 24],
    [3, -8, 4, -59, 25],
    [17, -2, 35, -45, 24],
    [-12, 20, -48, 5, 24],
  ] as const;
  const linhas = (sobra: number, cor: string) =>
    partes.map(([a, b, c, d, w]) => `<path d="M${a} ${b}L${c} ${d}" stroke="${cor}" stroke-width="${w + sobra}"/>`).join('');
  return (
    `<g transform="translate(25.5 25) scale(.305)">` +
    linhas(17, TRACO) +
    `<path d="M-20 42Q3 50 27 42L31 64Q4 74 -23 64Z" fill="#9bb9c2" stroke-width="8.5"/>` +
    linhas(0, '#fbf1da') +
    `<path d="M27 2Q32 22 14 34Q2 41 -12 36" stroke="#dccdb8" stroke-width="9"/>` +
    `<path d="M-19 44Q4 53 26 44" stroke-width="8"/>` +
    `</g>`
  );
}

const DESENHOS = {
  livre: luva(),
  foice:
    '<path d="M27 25L42 43" stroke-width="8.600"/><path d="M27 25L42 43" stroke="#c8a076" stroke-width="3.800"/>' +
    '<path d="M25 28Q38 13 24 6Q9 1 3 19Q14 9 22 13Q29 17 20 24Z" fill="#9bb9c2"/><path d="M7 14Q15 7 23 10" stroke="#eef2ee" stroke-width="2.200"/>',
  enxada:
    '<path d="M8 43L32 13" stroke-width="8.600"/><path d="M8 43L32 13" stroke="#c8a076" stroke-width="3.800"/>' +
    '<path d="M22 5Q37 3 44 18Q45 27 41 34Q33 32 29 25Q31 16 20 12Z" fill="#9bb9c2"/><path d="M38 14Q42 21 40 30" stroke="#c3d6da" stroke-width="2.200"/>',
  semente:
    '<path d="M12 12L36 12L39 41L9 41Z" fill="#dfc29a"/><path d="M31 12L36 12L39 41L33 41Z" fill="#c8a076" stroke="none"/>' +
    '<path d="M11 6L37 6L36 14L12 14Z" fill="#f3e5c9"/><path d="M12 12L36 12L39 41L9 41Z"/>' +
    '<path d="M24 35L24 26" /><path d="M24 28Q15 28 15 20Q24 19 24 28Z" fill="#92a968"/><path d="M24 27Q24 18 33 19Q33 27 24 27Z" fill="#b8c981"/>',
  regador:
    '<path d="M31 17Q45 14 43 26Q41 35 33 34" stroke-width="6.400"/><path d="M31 17Q45 14 43 26Q41 35 33 34" stroke="#9bb9c2" stroke-width="2"/>' +
    '<path d="M17 25L7 13L4 16L15 35Z" fill="#7c9fab"/><path d="M9 8L1 16L4 19L12 11Z" fill="#c3d6da"/>' +
    '<path d="M15 18L34 18L36 40Q25 44 13 40Z" fill="#9bb9c2"/><path d="M29 18L34 18L36 40L30 42Z" fill="#7c9fab" stroke="none"/>' +
    '<path d="M15 18L34 18L36 40Q25 44 13 40Z"/><path d="M15 18Q24.500 13 34 18Q24.500 23 15 18Z" fill="#c3d6da"/>',
  cesto:
    '<path d="M10 22Q10 5 24 5Q38 5 38 22" stroke-width="6.400"/><path d="M10 22Q10 5 24 5Q38 5 38 22" stroke="#c8a076" stroke-width="2"/>' +
    '<path d="M6 22L42 22L37 42L11 42Z" fill="#dfc29a"/><path d="M34 22L42 22L37 42L31 42Z" fill="#c8a076" stroke="none"/>' +
    '<g stroke-width="1.600"><path d="M9 32L39 32"/><path d="M17 27L18 42"/><path d="M24 27L24 42"/><path d="M31 27L30 42"/></g>' +
    '<path d="M6 22L42 22L37 42L11 42Z"/><path d="M4 20Q4 18 6 18L42 18Q44 18 44 20L44 25Q44 27 42 27L6 27Q4 27 4 25Z" fill="#f3e5c9"/>',

  alface:
    '<path d="M24 42Q9 44 6 33Q1 25 9 20Q10 10 20 11Q26 5 33 11Q43 12 41 22Q47 30 40 36Q35 44 24 42Z" fill="#92a968"/>' +
    '<path d="M24 38Q13 38 13 29Q11 21 19 19Q25 13 31 19Q38 22 35 30Q34 38 24 38Z" fill="#b8c981"/>' +
    '<path d="M24 33Q18 32 19 26Q24 21 29 26Q30 32 24 33Z" fill="#e6e8cc" stroke-width="1.800"/>' +
    '<g stroke-width="1.600"><path d="M9 30L13 30"/><path d="M36 17L33 20"/><path d="M37 34L34 32"/></g>',
  cenoura:
    '<path d="M27 19Q20 4 12 8Q15 14 25 20Z" fill="#92a968"/><path d="M27 19Q24 3 33 3Q37 10 29 20Z" fill="#b8c981"/><path d="M28 20Q38 6 44 13Q41 20 30 22Z" fill="#6f8a57"/>' +
    '<path d="M20 19Q30 13 34 24Q33 31 8 45Q5 45 6 42Q13 24 20 19Z" fill="#e38d4f"/>' +
    '<g stroke-width="1.700"><path d="M17 25L22 28"/><path d="M29 29L25 26"/><path d="M13 33L17 36"/></g>',
  milho:
    '<path d="M24 3Q35 6 34 25Q33 36 24 40Q15 36 14 25Q13 6 24 3Z" fill="#efc65f"/>' +
    '<g stroke-width="1.500"><path d="M20 6L20 30"/><path d="M28 6L28 30"/><path d="M15 14L33 14"/><path d="M14 21L34 21"/></g>' +
    '<path d="M23 45Q7 41 8 19Q20 25 24 45Z" fill="#92a968"/><path d="M25 45Q41 41 40 19Q28 25 24 45Z" fill="#b8c981"/>',

  tomate:
    '<circle cx="24" cy="27" r="17" fill="#d9584a"/><path d="M36 16A17 17 0 0 1 20 43A20 20 0 0 0 36 16Z" fill="#ae3d36" stroke="none"/><circle cx="24" cy="27" r="17"/><path d="M24 11L16 6M24 11L32 6M24 11L13 15M24 11L35 15M24 11L24 4" stroke="#6f8a57" stroke-width="3.400"/><path d="M14 23Q15 18 19 17" stroke="#fff1e0" stroke-width="3"/>',
  batata:
    '<path d="M9 30Q6 14 22 12Q42 8 43 22Q44 38 26 40Q11 42 9 30Z" fill="#dcb47a"/><path d="M39 17Q46 36 24 40Q40 34 39 17Z" fill="#bd945c" stroke="none"/><path d="M9 30Q6 14 22 12Q42 8 43 22Q44 38 26 40Q11 42 9 30Z"/><g stroke="#8a6338" stroke-width="3.400"><path d="M18 22L18 22.200"/><path d="M28 31L28 31.200"/><path d="M32 19L32 19.200"/></g>',
  feijao:
    '<path d="M13 7Q23 6 23 14Q23 34 14 43Q6 36 10 26Q14 18 13 7Z" fill="#e2b878"/><path d="M29 7Q39 4 39 12Q40 30 46 39Q36 45 31 36Q26 24 29 7Z" fill="#e2b878"/><g stroke="#b4553f" stroke-width="5"><path d="M17 16L17 17"/><path d="M16 27L15.500 28"/><path d="M33 16L33 17"/><path d="M36 29L37 30"/></g>',
  morango:
    '<path d="M7 17Q24 8 41 17Q40 33 24 45Q8 33 7 17Z" fill="#d6453f"/><path d="M24 14L13 9M24 14L35 9M24 14L24 4" stroke="#6f8a57" stroke-width="4"/><g stroke="#f8d98a" stroke-width="3"><path d="M16 22L16 22.200"/><path d="M27 25L27 25.200"/><path d="M33 20L33 20.200"/><path d="M21 33L21 33.200"/></g>',
  abobora:
    '<ellipse cx="24" cy="29" rx="20" ry="15" fill="#eda23d"/><path d="M24 14Q10 29 24 44M24 14Q38 29 24 44" stroke="#b86f24" stroke-width="2"/><ellipse cx="24" cy="29" rx="20" ry="15"/><path d="M23 14Q22 7 29 5" stroke="#987252" stroke-width="5"/>',
  trigo:
    '<path d="M24 44L24 18M24 44L13 22M24 44L35 22"/><g fill="#efc65f"><path d="M24 3Q31 12 24 22Q17 12 24 3Z"/><path d="M8 10Q18 14 15 25Q7 21 8 10Z"/><path d="M40 10Q30 14 33 25Q41 21 40 10Z"/></g>',
  cana:
    '<g stroke-width="11"><path d="M15 43L19 8"/><path d="M33 43L29 8"/></g><g stroke="#c3b458" stroke-width="6"><path d="M15 43L19 8"/><path d="M33 43L29 8"/></g><g stroke="#8a5670" stroke-width="3"><path d="M14 30L21 31M16 18L22 19M27 31L35 30M26 19L33 18"/></g><path d="M19 8Q12 2 5 6M29 8Q36 2 43 6" stroke="#6f8a57" stroke-width="3.600"/>',
  laranja:
    '<circle cx="24" cy="28" r="17" fill="#eda23d"/><path d="M36 17A17 17 0 0 1 20 44A20 20 0 0 0 36 17Z" fill="#c9802a" stroke="none"/><circle cx="24" cy="28" r="17"/><path d="M24 11Q28 2 40 6Q36 16 24 11Z" fill="#92a968"/><g stroke="#c9802a" stroke-width="3"><path d="M17 23L17 23.200"/><path d="M29 33L29 33.200"/></g>',
  banana:
    '<path d="M36 6Q44 30 22 41Q12 45 6 37Q26 36 30 8Z" fill="#efc65f"/><path d="M38 14Q38 36 16 42Q32 46 41 32Q45 22 38 14Z" fill="#d9a548"/><path d="M30 8L36 6" stroke="#8a6338" stroke-width="4"/>',
  trator:
    '<path d="M14 10L28 10L30 24L14 24Z" fill="#c3d6da"/><path d="M6 24L40 24L42 33L6 33Z" fill="#cf6f5c"/><path d="M34 24L34 15" stroke-width="4"/><circle cx="14" cy="34" r="10" fill="#6e5a4c"/><circle cx="14" cy="34" r="3.500" fill="#f3e5c9"/><circle cx="37" cy="38" r="6" fill="#6e5a4c"/>',
  estrada:
    '<path d="M17 5L31 5L43 44L5 44Z" fill="#d9b98c"/><g stroke-width="2.200"><path d="M24 10L24 15M24 22L24 28M24 35L24 40"/></g>',
  setor:
    '<path d="M4 24L24 14L44 24L24 34Z" fill="#b8c981"/><path d="M4 24L24 34L24 40L4 30Z" fill="#987252"/><path d="M44 24L24 34L24 40L44 30Z" fill="#8a6338"/><path d="M24 22L24 4L36 8L24 13" fill="#cf6f5c"/>',
  cafe:
    '<circle cx="15" cy="31" r="10" fill="#cf3f3a"/><circle cx="33" cy="32" r="10" fill="#cf3f3a"/><circle cx="24" cy="20" r="10" fill="#d9584a"/><path d="M26 10Q34 2 44 8Q38 17 26 10Z" fill="#92a968"/>',
  farinha:
    '<path d="M12 44Q5 32 17 17L14 7L34 7L31 17Q43 32 36 44Z" fill="#fbf5e8"/><path d="M17 17L31 17" stroke="#987252" stroke-width="4"/><path d="M24 40L24 26M24 38L18 28M24 38L30 28" stroke="#cf9f45" stroke-width="3"/>',
  fuba:
    '<path d="M12 44Q5 32 17 17L14 7L34 7L31 17Q43 32 36 44Z" fill="#f6d67c"/><path d="M17 17L31 17" stroke="#987252" stroke-width="4"/><path d="M20 39Q18 28 24 24Q30 28 28 39Z" fill="#efb93f"/>',
  acucar:
    '<path d="M12 44Q5 32 17 17L14 7L34 7L31 17Q43 32 36 44Z" fill="#eef3f3"/><path d="M17 17L31 17" stroke="#987252" stroke-width="4"/><path d="M15 39L24 26L33 39Z" fill="#fff"/>',
  torrado:
    '<path d="M12 44Q5 32 17 17L14 7L34 7L31 17Q43 32 36 44Z" fill="#c79a6c"/><path d="M17 17L31 17" stroke="#987252" stroke-width="4"/><ellipse cx="24" cy="32" rx="9" ry="7" fill="#7a4a35"/><path d="M16 31Q24 28 24 32Q25 36 32 33" stroke-width="2"/>',
  queijo:
    '<path d="M4 26L32 9L44 24L44 39L4 39Z" fill="#f4d06f"/><path d="M4 26L44 24" stroke-width="2"/><g fill="#cf9f45" stroke-width="1.800"><circle cx="15" cy="33" r="3"/><circle cx="29" cy="31" r="4"/><circle cx="38" cy="35" r="2"/></g>',
  geleia:
    '<path d="M11 17L37 17L36 42Q35 45 32 45L16 45Q13 45 12 42Z" fill="#cf4a45"/><path d="M8 18L13 5L35 5L40 18L32 15L24 18L16 15Z" fill="#fbf5e8"/>',
  doce:
    '<path d="M11 17L37 17L36 42Q35 45 32 45L16 45Q13 45 12 42Z" fill="#eda23d"/><path d="M8 18L13 5L35 5L40 18L32 15L24 18L16 15Z" fill="#9bb9c2"/>',
  pao:
    '<path d="M5 30Q5 15 24 13Q43 15 43 30Q42 38 24 38Q6 38 5 30Z" fill="#d9994f"/><path d="M15 18L19 28M24 16L27 27M33 18L35 27" stroke="#f6dca8" stroke-width="4"/>',
  bolo:
    '<path d="M4 22L28 10L44 21L44 35L22 44L4 34Z" fill="#eab85c"/><path d="M4 22L28 10L44 21L22 31Z" fill="#c9803f"/><path d="M22 31L22 44"/>',
  moinho:
    '<path d="M15 44L18 20L30 20L33 44Z" fill="#f3e5c9"/><path d="M15 21L24 11L33 21Z" fill="#cd8a6a"/><path d="M21 44L21 35L27 35L27 44Z" fill="#987252"/><path d="M24 18L8 6M24 18L40 6M24 18L10 31M24 18L38 31" stroke-width="5.500"/><path d="M24 18L8 6M24 18L40 6M24 18L10 31M24 18L38 31" stroke="#fbf5e8" stroke-width="2.200"/>',
  queijaria:
    '<path d="M9 22L9 43L39 43L39 22" fill="#fbf0d8"/><path d="M3 24L24 6L45 24Z" fill="#efc977"/><path d="M14 38L26 28L34 38Z" fill="#f4d06f"/>',
  engenho:
    '<path d="M31 24L31 4L40 4L40 24" fill="#c98468"/><path d="M6 24L6 43L42 43L42 24" fill="#d9b088"/><path d="M2 26L24 11L46 26Z" fill="#cd8a6a"/><circle cx="18" cy="34" r="8" fill="#987252"/><path d="M18 26L18 42M10 34L26 34" stroke="#dfc29a" stroke-width="2.200"/>',
  cozinha:
    '<path d="M8 22L8 43L40 43L40 22" fill="#f3d9cf"/><path d="M3 24L24 7L45 24Z" fill="#c9705c"/><path d="M15 40L16 30L25 30L26 40Z" fill="#cf4a45"/><path d="M14 30L16 25L25 25L27 30Z" fill="#fbf5e8"/><path d="M31 43L31 31L37 31L37 43" fill="#7f9a5c"/>',
  forno:
    '<path d="M30 16L30 3L38 3L38 20" fill="#c98468"/><path d="M4 38Q4 11 24 11Q44 11 44 38Z" fill="#d58f70"/><path d="M2 38L46 38L46 45L2 45Z" fill="#c9bba6"/><path d="M14 38Q14 24 24 24Q34 24 34 38Z" fill="#4a342a"/><path d="M19 38Q18 32 24 28Q30 32 29 38Z" fill="#eda23d" stroke="none"/>',
  torrefacao:
    '<path d="M8 22L8 43L40 43L40 22" fill="#c98468"/><path d="M3 24L24 7L45 24Z" fill="#8d7f86"/><ellipse cx="24" cy="33" rx="9" ry="6.500" fill="#7a4a35"/><path d="M16 32Q24 29 24 33Q25 37 32 34" stroke-width="2"/>',
  fabrica:
    '<path d="M30 20L31 4L39 4L40 20" fill="#c98468"/><path d="M4 43L4 24L16 15L16 24L28 15L28 24L44 24L44 43Z" fill="#dfc29a"/><path d="M11 31L17 31L17 36L11 36ZM24 31L30 31L30 36L24 36Z" fill="#c3d6da"/>',
  marca:
    '<path d="M6 8L42 8L42 32L6 32Z" fill="#f4e3c1"/><path d="M13 32L13 45M35 32L35 45" stroke-width="5"/><circle cx="24" cy="20" r="8" fill="#c4483a"/>',
  producao:
    '<circle cx="9" cy="24" r="6.500" fill="#b8c981"/><circle cx="39" cy="24" r="6.500" fill="#cf6f5c"/><path d="M18 24L29 24M25 18L30 24L25 30" stroke-width="3.600"/>',
  paiol:
    '<path d="M8 20L8 42L40 42L40 20" fill="#dfc29a"/><path d="M4 23L24 5L44 23Z" fill="#9bb9c2"/><path d="M17 42L17 27L31 27L31 42Z" fill="#987252"/><path d="M17 27L31 42M31 27L17 42" stroke-width="1.800"/>',
  pedido:
    '<path d="M9 8L39 8L39 44L9 44Z" fill="#fbf5e8"/><circle cx="24" cy="8" r="4.500" fill="#cf6f5c"/><g stroke-width="2.200"><path d="M16 20L32 20"/><path d="M16 28L32 28"/><path d="M16 36L26 36"/></g>',
  estrela:
    '<path d="M24 4L30 17L44 19L34 29L37 43L24 36L11 43L14 29L4 19L18 17Z" fill="#efc65f"/>',
  sobe: '<path d="M24 8L40 28L30 28L30 40L18 40L18 28L8 28Z" fill="#92a968"/>',
  desce: '<path d="M24 40L8 20L18 20L18 8L30 8L30 20L40 20Z" fill="#cf6f5c"/>',

  moeda:
    '<circle cx="24" cy="24" r="19" fill="#efc65f"/><path d="M37 11A19 19 0 0 1 24 43A24 24 0 0 0 37 11Z" fill="#d9a548" stroke="none"/><circle cx="24" cy="24" r="19"/>' +
    '<circle cx="24" cy="24" r="12.500" stroke-width="1.800"/><path d="M24 31L24 22" stroke-width="2.200"/><path d="M24 25Q17 25 17 18Q24 18 24 25Z" fill="#fbf5e8" stroke-width="1.800"/><path d="M24 23Q24 16 31 17Q31 23 24 23Z" fill="#fbf5e8" stroke-width="1.800"/>',
  relogio:
    '<circle cx="24" cy="24" r="19" fill="#fbf5e8"/><path d="M24 12L24 25L33 30" fill="none"/>',
  caminhonete:
    '<path d="M25 20L28 9L39 9L43 20Z" fill="#c3d6da"/><path d="M2 20L46 20L46 34L2 34Z" fill="#9bb9c2"/><path d="M2 28L46 28L46 34L2 34Z" fill="#7c9fab" stroke="none"/><path d="M2 20L46 20L46 34L2 34Z"/><path d="M25 20L25 34"/>' +
    '<path d="M4 20Q5 13 10 15Q14 10 18 15Q23 14 22 20Z" fill="#92a968"/>' +
    '<circle cx="12" cy="35" r="5.500" fill="#fbf5e8" stroke-width="3.600"/><circle cx="36" cy="35" r="5.500" fill="#fbf5e8" stroke-width="3.600"/>',
  melhorar:
    '<path d="M24 5L42 24L32 24L32 42L16 42L16 24L6 24Z" fill="#b8c981"/><path d="M27 8L42 24L32 24L32 42L27 42Z" fill="#92a968" stroke="none"/><path d="M24 5L42 24L32 24L32 42L16 42L16 24L6 24Z"/>',
  lote:
    '<path d="M24 19L46 31L24 43L2 31Z" fill="#b8c981"/><path d="M2 31L24 43L24 47L2 35Z" fill="#9c7556"/><path d="M46 31L24 43L24 47L46 35Z" fill="#86624a"/>' +
    '<path d="M24 32L24 18" stroke-width="7"/><path d="M24 32L24 18" stroke="#c8a076" stroke-width="2.400"/>' +
    '<path d="M9 4L39 3L40 18L10 19Z" fill="#dfc29a"/><path d="M16 9L33 8.500"/><path d="M16 14L28 13.600"/>',
  casa: '<path d="M10 22L10 42L38 42L38 22" fill="#f3e5c9"/><path d="M4 25L24 7L44 25Z" fill="#e38d4f"/><path d="M20 42L20 30L28 30L28 42" fill="#987252"/>',
  galinha:
    '<path d="M8 20Q14 24 22 24Q22 10 32 10Q42 12 38 26Q38 40 24 40Q9 40 8 20Z" fill="#fbf5e8"/><path d="M29 11Q29 4 34 7Q38 4 38 12" fill="#e38d4f"/><path d="M39 17L45 19L39 22Z" fill="#efc65f"/><path d="M33 17L33 17.1" stroke-width="3.400"/><path d="M20 40L20 45M28 40L28 45"/>',
  leite:
    '<path d="M17 4L31 4L31 12Q37 17 37 24L37 42Q37 45 34 45L14 45Q11 45 11 42L11 24Q11 17 17 12Z" fill="#fbf5e8"/><path d="M17 4L31 4L31 10L17 10Z" fill="#9bb9c2"/><path d="M13 27L35 27L35 37L13 37Z" fill="#c3d6da"/>',
  trufa:
    '<path d="M10 28Q6 14 18 13Q24 7 32 13Q44 16 39 29Q42 40 28 41Q14 45 10 28Z" fill="#86624a"/><g stroke-width="1.800"><path d="M17 22L20 25"/><path d="M28 18L31 22"/><path d="M25 32L29 34"/><path d="M15 32L18 33"/></g>',
  mel:
    '<path d="M12 16L36 16Q42 24 40 34Q38 44 24 44Q10 44 8 34Q6 24 12 16Z" fill="#eda23d"/><path d="M11 7L37 7L37 16L11 16Z" fill="#dfc29a"/><path d="M16 26Q24 22 32 26L32 36Q24 39 16 36Z" fill="#fbf1da"/>',
  vaca:
    '<path d="M10 14Q3 6 8 4Q10 10 16 11M38 14Q45 6 40 4Q38 10 32 11" fill="#dfc29a"/><path d="M11 14Q24 6 37 14Q40 28 34 34L14 34Q8 28 11 14Z" fill="#fbf5e8"/><path d="M13 15Q20 12 21 20Q16 26 12 22Z" fill="#987252"/><ellipse cx="24" cy="35" rx="14" ry="9" fill="#eeb9a6"/><path d="M19 35L19 36M29 35L29 36M18 22L18 23M31 22L31 23" stroke-width="3.400"/>',
  porco:
    '<path d="M9 18L8 5L20 11M39 18L40 5L28 11" fill="#e8a89a"/><circle cx="24" cy="26" r="18" fill="#eeb9a6"/><ellipse cx="24" cy="31" rx="9" ry="7" fill="#e8a89a"/><path d="M21 31L21 32M27 31L27 32M16 21L16 22M32 21L32 22" stroke-width="3.400"/>',
  abelha:
    '<ellipse cx="16" cy="15" rx="8" ry="10" fill="#c3d6da"/><ellipse cx="30" cy="14" rx="8" ry="10" fill="#c3d6da"/><ellipse cx="24" cy="30" rx="18" ry="13" fill="#efc65f"/><path d="M20 18Q16 30 20 42M30 18Q27 30 30 42" stroke-width="4"/><path d="M36 27L36 28" stroke-width="4"/>',
  adubo:
    '<path d="M13 14Q24 18 35 14L40 40Q24 47 8 40Z" fill="#987252"/><path d="M15 7L24 11L33 7L35 14Q24 18 13 14Z" fill="#c8a076"/><path d="M24 37L24 26M24 30Q16 30 16 23Q24 22 24 30M24 29Q24 21 32 22Q32 29 24 29" fill="#b8c981"/>',
  // Água e energia (Etapa 7).
  poco:
    '<path d="M11 22L13 8L35 8L37 22" fill="none" stroke-width="3.600"/><path d="M6 12L24 3L42 12Z" fill="#cf6f5c"/>' +
    '<path d="M24 8L24 22" stroke-width="2.200"/><path d="M20 20L28 20L27 27L21 27Z" fill="#c8a076"/>' +
    '<path d="M8 28L40 28L37 44L11 44Z" fill="#c9bba6"/><ellipse cx="24" cy="28" rx="16" ry="4.500" fill="#9bb9c2"/>' +
    '<g stroke-width="1.600"><path d="M11 36L37 36"/><path d="M20 33L20 36M30 36L30 44"/></g>',
  caixa:
    '<path d="M13 30L9 45M35 30L39 45M24 31L24 45" stroke-width="4"/><path d="M9 11L9 30Q24 37 39 30L39 11Z" fill="#9bb9c2"/>' +
    '<path d="M31 13L39 11L39 30L31 33Z" fill="#7c9fab" stroke="none"/><path d="M9 11L9 30Q24 37 39 30L39 11"/><ellipse cx="24" cy="11" rx="15" ry="5.500" fill="#c3d6da"/>',
  irrigador:
    '<path d="M24 44L24 24" stroke-width="7"/><path d="M24 44L24 24" stroke="#9bb9c2" stroke-width="2.400"/><path d="M14 44L34 44" stroke-width="4"/>' +
    '<circle cx="24" cy="22" r="5.500" fill="#cf6f5c"/><g stroke="#4f8aa6" stroke-width="3"><path d="M17 17Q9 9 4 18"/><path d="M31 17Q39 9 44 18"/><path d="M24 13L24 4"/></g>',
  placa:
    '<path d="M24 32L24 44M15 44L33 44" stroke-width="3.600"/><path d="M12 10L44 10L36 33L4 33Z" fill="#5f7f9e"/>' +
    '<g stroke="#c3d6da" stroke-width="1.800"><path d="M23 11L15 32M34 11L26 32M9 22L40 22"/></g><path d="M12 10L44 10L36 33L4 33Z"/>',
  catavento:
    '<path d="M21 22L18 45L30 45L27 22Z" fill="#f3e5c9"/><g fill="#fbf5e8"><path d="M24 19Q17 10 22 3Q30 8 24 19Z"/><path d="M24 19Q36 18 40 27Q30 31 24 19Z"/><path d="M24 19Q17 29 8 27Q10 17 24 19Z"/></g>' +
    '<circle cx="24" cy="19" r="3.500" fill="#cf6f5c"/>',
  bateria:
    '<path d="M18 7L30 7L30 12L18 12Z" fill="#9bb9c2"/><path d="M11 12L37 12L37 43L11 43Z" fill="#b8c981"/>' +
    '<path d="M31 12L37 12L37 43L31 43Z" fill="#92a968" stroke="none"/><path d="M11 12L37 12L37 43L11 43Z"/><path d="M26 17L17 30L23 30L21 39L31 25L25 25Z" fill="#efc65f"/>',
  lapis: '<path d="M9 39L12 28L31 9L39 17L20 36Z" fill="#efc65f"/><path d="M9 39L12 28L20 36Z" fill="#f3e5c9"/>',
  pausa: '<path d="M13 10L20 10L20 38L13 38Z" fill="#fbf5e8"/><path d="M28 10L35 10L35 38L28 38Z" fill="#fbf5e8"/>',
  continuar: '<path d="M15 9L38 24L15 39Z" fill="#b8c981"/>',
  menu: '<g stroke-width="4.400"><path d="M10 14L38 14"/><path d="M10 24L38 24"/><path d="M10 34L38 34"/></g>',
  fechar: '<g stroke-width="5"><path d="M13 13L35 35"/><path d="M35 13L13 35"/></g>',
  voltar: '<path d="M29 10L15 24L29 38" stroke-width="5"/>',
  som:
    '<path d="M6 18L14 18L25 9L25 39L14 30L6 30Z" fill="#9bb9c2"/><g stroke-width="3"><path d="M32 18Q36 24 32 30"/><path d="M37 12Q45 24 37 36"/></g>',
  mudo: '<path d="M6 18L14 18L25 9L25 39L14 30L6 30Z" fill="#e6ddcb"/><g stroke-width="3"><path d="M32 19L42 29"/><path d="M42 19L32 29"/></g>',
  guardar:
    '<path d="M8 28L8 41L40 41L40 28" fill="#dfc29a"/><path d="M24 31L24 7" stroke-width="3.600"/><path d="M15 16L24 6L33 16" stroke-width="3.600"/>',
  trazer:
    '<path d="M8 28L8 41L40 41L40 28" fill="#dfc29a"/><path d="M24 6L24 30" stroke-width="3.600"/><path d="M15 21L24 31L33 21" stroke-width="3.600"/>',
  desfazer: '<path d="M10 18L29 18Q41 18 41 29Q41 40 29 40L17 40" stroke-width="5"/><path d="M19 8L9 18L19 28" stroke-width="5"/>',
  recomecar: '<path d="M38 17A16 16 0 1 0 40 27" stroke-width="3.800"/><path d="M40 7L39 18L28 17" stroke-width="3.800"/>',
  cheia: '<path d="M8 18L8 8L18 8M30 8L40 8L40 18M40 30L40 40L30 40M18 40L8 40L8 30" stroke-width="5"/>',
  instalar:
    '<path d="M13 4L35 4Q38 4 38 7L38 41Q38 44 35 44L13 44Q10 44 10 41L10 7Q10 4 13 4Z" fill="#c3d6da"/><path d="M24 14L24 32"/><path d="M15 23L33 23"/>',
} satisfies Record<IdFerramenta | IdCultura | string, string>;

export type NomeDoIcone = keyof typeof DESENHOS;

export function icone(nome: NomeDoIcone, classe = ''): HTMLElement {
  const caixa = el('span', { class: `icone ${classe}`.trim(), 'aria-hidden': 'true' });
  caixa.innerHTML =
    `<svg viewBox="0 0 48 48" fill="none" stroke="${TRACO}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">` +
    `${DESENHOS[nome]}</svg>`;
  return caixa;
}
