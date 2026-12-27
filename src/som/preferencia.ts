import { guardar, lembrar } from '../tela/memoria';

/** Som ligado ou não. É do aparelho, não da fazenda. O menu muda; `ligarSom` obedece. */
const ouvintes = new Set<(ligado: boolean) => void>();
let ligado = lembrar('som') !== 'nao';

export const preferenciaDoSom = {
  get ligado(): boolean {
    return ligado;
  },
  mudar(novo: boolean): void {
    if (novo === ligado) return;
    ligado = novo;
    guardar('som', novo ? null : 'nao');
    for (const ouvinte of [...ouvintes]) ouvinte(novo);
  },
  aoMudar(ouvinte: (ligado: boolean) => void): () => void {
    ouvintes.add(ouvinte);
    return () => ouvintes.delete(ouvinte);
  },
};
