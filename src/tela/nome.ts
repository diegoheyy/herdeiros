import { LETRAS_DO_NOME, limparNome, nomeDoAjudante, nomeOriginal, type Jogo } from '../contratos';
import { el } from './elementos';

/** Onde começam os nomes de "Sortear outro": bem depois de quem a fazenda vai contratar. */
const SORTEIO_A_PARTIR_DE = 1000;

/**
 * O campo de trocar o nome. Fica no alto da tela, que o teclado do celular não cobre. O texto é do
 * jogador: entra e sai como texto, nunca como HTML.
 */
export function criarRenomeio(o: { onde: HTMLElement; jogo: Jogo; aoSalvar: (ajudante: number, nome: string) => void }) {
  let vez = 0;
  const fechar = () => o.onde.replaceChildren();

  return {
    fechar,
    /** O nome de um setor. */
    abrirTexto(inicial: string, salvar: (texto: string) => void, letras = LETRAS_DO_NOME): void {
      const campo = el('input', { type: 'text', id: 'nome-novo', maxlength: letras, autocomplete: 'off', enterkeyhint: 'done' });
      campo.value = inicial;
      const formulario = el(
        'form',
        { class: 'papel', id: 'renomear', 'aria-label': 'Trocar o nome' },
        el('label', { for: 'nome-novo' }, 'Novo nome', el('button', { type: 'button', class: 'trocar', id: 'nome-cancelar', aoClicar: fechar }, 'Cancelar')),
        campo,
        el('button', { type: 'submit', class: 'forte', id: 'nome-salvar' }, 'Salvar'),
      );
      formulario.addEventListener('submit', (e) => {
        e.preventDefault();
        salvar(campo.value);
        fechar();
      });
      formulario.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') fechar();
        e.stopPropagation();
      });
      o.onde.replaceChildren(formulario);
      campo.focus();
      campo.select();
    },
    abrir(ajudante: number): void {
      const { estado } = o.jogo;
      const campo = el('input', { type: 'text', id: 'nome-novo', maxlength: LETRAS_DO_NOME, autocomplete: 'off', enterkeyhint: 'done' });
      campo.value = nomeDoAjudante(estado, ajudante);
      const sortearOutro = () => {
        const usados = new Set(estado.gente?.ajudantes.map((_, i) => nomeDoAjudante(estado, i)));
        do campo.value = nomeOriginal(estado.semente, SORTEIO_A_PARTIR_DE + ajudante * 97 + vez++);
        while (usados.has(campo.value) || limparNome(campo.value) !== campo.value);
      };
      const formulario = el(
        'form',
        { class: 'papel', id: 'renomear', 'aria-label': 'Trocar o nome' },
        el('label', { for: 'nome-novo' }, 'Novo nome', el('button', { type: 'button', class: 'trocar', id: 'nome-cancelar', aoClicar: fechar }, 'Cancelar')),
        campo,
        el('button', { type: 'button', class: 'trocar', id: 'nome-sortear', aoClicar: sortearOutro }, 'Sortear outro'),
        el('button', { type: 'submit', class: 'forte', id: 'nome-salvar' }, 'Salvar'),
      );
      formulario.addEventListener('submit', (e) => {
        e.preventDefault();
        o.aoSalvar(ajudante, campo.value);
        fechar();
      });
      formulario.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') fechar();
        e.stopPropagation();
      });
      o.onde.replaceChildren(formulario);
      campo.focus();
      campo.select();
    },
  };
}
