import { Text, type Sprite } from 'pixi.js';
import { LADO_DO_LOTE, LADO_DO_PREDIO, LOTE_DA_SEDE, PREDIOS, loteDoQuadrado, paraMundo, type EnderecoLote, type Estado, type IdPredio, type Ponto } from '../contratos';
import type { Efeitos } from './efeitos';
import type { Figuras } from './figuras';
import { sprite, vestir, type LoteNoMapa } from './lote-no-mapa';
import { erguer } from './obras';
import { ALOJAMENTO, ESTERQUEIRA, PAIOL, pecaDoPredio, type VidaNaSede } from './sede';

/**
 * OS PRÉDIOS DA CASA QUE MUDARAM DE LUGAR. Enquanto está no lugar de nascença, quem desenha é `sede.ts`; fora dele,
 * o prédio entra na ordem do lote em que está, como as fábricas.
 */
const NASCENCA: Readonly<Record<IdPredio, Ponto>> = { paiol: PAIOL, alojamento: ALOJAMENTO, esterqueira: ESTERQUEIRA };

/** O pé do prédio, contado do canto do lote da casa, esteja onde estiver. */
export function ondeFica(estado: Estado, predio: IdPredio): Ponto {
  const canto = estado.sede?.predios[predio];
  if (!canto) return NASCENCA[predio];
  return { x: canto.x + LADO_DO_PREDIO / 2 - LOTE_DA_SEDE.x * LADO_DO_LOTE, y: canto.y + LADO_DO_PREDIO / 2 - LOTE_DA_SEDE.y * LADO_DO_LOTE };
}

interface Desenho {
  readonly dono: LoteNoMapa;
  readonly onde: string;
  readonly corpo: Sprite;
  readonly sombra: Sprite;
  readonly conta: Text;
}

export function montarPredios(figuras: Figuras, efeitos: Efeitos, calmo: () => boolean) {
  const desenhos = new Map<IdPredio, Desenho>();
  const obras = new Set<IdPredio>();

  function tirar(predio: IdPredio): boolean {
    const d = desenhos.get(predio);
    if (!d) return false;
    for (const coisa of [d.corpo, d.sombra, d.conta]) if (!coisa.destroyed) coisa.destroy();
    desenhos.delete(predio);
    return true;
  }

  return {
    /** Devolve se o desenho mudou. */
    mover(estado: Estado, vida: VidaNaSede, lote: (endereco: EnderecoLote) => LoteNoMapa | null): boolean {
      let mudou = false;
      for (const predio of PREDIOS) {
        const canto = estado.sede?.predios[predio];
        const meio = canto && { x: canto.x + LADO_DO_PREDIO / 2, y: canto.y + LADO_DO_PREDIO / 2 };
        const endereco = meio && loteDoQuadrado({ x: Math.floor(meio.x), y: Math.floor(meio.y) });
        const item = endereco && lote(endereco);
        const peca = item && pecaDoPredio(figuras, vida, predio);
        if (!meio || !endereco || !item || !peca) {
          mudou = tirar(predio) || mudou;
          continue;
        }
        const onde = `${canto.x},${canto.y}`;
        let d = desenhos.get(predio);
        if (!d || d.dono !== item || d.onde !== onde || d.corpo.destroyed) {
          tirar(predio);
          const local = { x: meio.x - endereco.x * LADO_DO_LOTE, y: meio.y - endereco.y * LADO_DO_LOTE };
          const p = paraMundo(local);
          const corpo = sprite(peca, p);
          const sombra = item.sombras.addChild(sprite(peca.sombra ?? figuras.miudeza('vazio'), p));
          const conta = new Text({ text: '', style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 30, fontWeight: '700', fill: '#4a342a', stroke: { color: '#fbf5e8', width: 8, join: 'round' } } });
          conta.anchor.set(0.5, 1);
          conta.position.set(p.x, p.y - 120);
          item.encaixar(corpo, local.x + local.y);
          item.encaixar(conta, local.x + local.y + 0.01);
          d = { dono: item, onde, corpo, sombra, conta };
          desenhos.set(predio, d);
          if (obras.delete(predio) && !calmo()) erguer(efeitos, corpo, sombra, { x: p.x + item.coisas.x, y: p.y + item.coisas.y });
          mudou = true;
        } else if (d.corpo.texture !== peca.textura) {
          vestir(d.corpo, peca);
          vestir(d.sombra, peca.sombra ?? figuras.miudeza('vazio'));
          mudou = true;
        }
        const quantos = predio === 'alojamento' && (vida.alojamento ?? 0) > 1 ? `x${vida.alojamento}` : '';
        if (d.conta.text !== quantos) [d.conta.text, mudou] = [quantos, true];
      }
      return mudou;
    },
    /** Mudou agora: sobe do chão quando o desenho for criado. */
    construir(predio: IdPredio): void {
      obras.add(predio);
    },
    /** O desenho dele, se está fora do lugar de nascença e na tela. */
    figura(predio: IdPredio): { readonly corpo: Sprite; readonly sombra: Sprite; readonly dono: LoteNoMapa } | null {
      const d = desenhos.get(predio);
      return d && !d.corpo.destroyed ? d : null;
    },
  };
}
