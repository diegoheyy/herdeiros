import {
  CORES_DA_MARCA,
  COR_DA_MARCA,
  DESENHOS_DA_MARCA,
  FABRICAS,
  LETRAS_DA_MARCA,
  TRACO_DA_MARCA,
  type Acao,
  type Cadeia,
  type IdDesenhoDaMarca,
  type IdFabrica,
  type IdProduto,
  type Marca,
  type PassoDaCadeia,
  type SituacaoDaFabrica,
} from '../contratos';
import { RESERVAS_DA_FABRICA } from '../dados';
import type { LinhasSeparadas } from './bichos';
import { botaoDePreco, linha, moldura, type OpcoesDoPainel } from './compras';
import { el } from './elementos';
import { icone } from './icones';
import { iconeDoProduto, nomeDoProduto } from './negocio';
import { NOME_DA_FABRICA, duracao, numero } from './textos';

/**
 * FÁBRICAS, MARCA E PRODUÇÃO NA TELA (Etapa 6)
 *
 * A aba "Fábricas", o painel de cada uma (receitas, fila e o que pode usar do paiol), a marca e a linha do
 * campo ao pote. O nome da marca é texto do jogador: entra sempre como texto, nunca como HTML.
 */
export interface AcoesDaIndustria {
  fazer(acao: Acao): boolean;
  comprar(acao: Acao, recado: string): void;
  /** Escolher onde fica, no mapa. */
  por(fabrica: IdFabrica): void;
  vender(fabrica: IdFabrica): void;
  abrir(fabrica: IdFabrica): void;
  ver(qual: 'producao' | 'marca'): void;
  aba(): void;
  /** Aonde se produz o que vem da terra ou dos bichos. */
  irAoCampo(produto: IdProduto): void;
  renomear(inicial: string, letras: number, salvar: (texto: string) => void): void;
}

/** Quando a aba aparece: antes disto, nem o dinheiro nem a colheita dão para uma fábrica. */
const LOTES_PARA_A_ABA = 5;

const FAZ: Record<IdFabrica, string> = {
  moinho: 'Trigo vira farinha, milho vira fubá',
  queijaria: 'Leite vira queijo',
  engenho: 'Cana vira açúcar',
  cozinha: 'Fruta com açúcar vira geleia e doce',
  forno: 'Faz pão e bolo',
  torrefacao: 'Café vira café torrado',
};
const minusculo = (p: IdProduto) => nomeDoProduto(p).toLowerCase();

const botao = (texto: string, chave: string, aoClicar: () => void, forte = false): HTMLButtonElement =>
  el('button', { type: 'button', class: forte ? 'forte' : 'trocar', 'data-foco': chave, 'data-industria': chave, aoClicar }, texto);

/** O que ela está fazendo, ou por que parou. */
export function dizerDaFabrica({ motivo, falta, fabrica }: SituacaoDaFabrica): string {
  switch (motivo) {
    case 'andando':
      return fabrica.fornada ? `Fazendo ${numero(fabrica.fornada.vezes)} de ${minusculo(fabrica.fornada.receita)}` : 'Começando';
    case 'escolher':
      return 'Parada: diga o que pode usar do paiol';
    case 'semFila':
      return 'Parada: escolha o que fazer';
    case 'falta':
      return `Parada: falta ${falta ? minusculo(falta) : 'ingrediente'} no paiol`;
    case 'guardado':
      return `Esperando: ${falta ? minusculo(falta) : 'o ingrediente'} está guardado para um pedido`;
    case 'paiolCheio':
      return 'Parada: paiol cheio';
  }
}

/** O rótulo redondo, com a cor e o desenho da marca. */
export function selo(marca: Pick<Marca, 'cor' | 'desenho'>, classe = ''): HTMLElement {
  const caixa = el('span', { class: `selo ${classe}`.trim(), 'aria-hidden': 'true' });
  caixa.style.background = COR_DA_MARCA[marca.cor]!;
  // O traço vem de uma lista fixa do jogo, nunca do que o jogador escreve.
  caixa.innerHTML = `<svg viewBox="0 0 24 24"><path fill="#fbf5e8" d="${TRACO_DA_MARCA[marca.desenho]}"/></svg>`;
  return caixa;
}

// ---------------------------------------------------------------- fábricas: as suas e as à venda
export function linhasDaIndustria(o: OpcoesDoPainel): LinhasSeparadas {
  const s = o.regras.situacaoDaIndustria(o.estado);
  const linhas: HTMLElement[] = [];
  const comprar: HTMLElement[] = [];
  if (!s || !o.estado.campo) return { cuidar: linhas, comprar };
  if (!s.fabricas.length && Object.keys(o.estado.lotes).length < LOTES_PARA_A_ABA) return { cuidar: linhas, comprar };
  if (s.fabricas.length) {
    const travadas = o.regras.cadeias(o.estado).filter((c) => c.trava !== null).length;
    linhas.push(linha('producao', 'Produção', travadas ? `Do campo ao pote: ${travadas} ${travadas === 1 ? 'parada' : 'paradas'}` : 'Do campo ao pote: tudo andando', botao('Ver', 'producao', () => o.industria.ver('producao'), true)));
    const marca = linha('marca', s.marca ? s.marca.nome : 'Sua marca', s.marca ? `Fama ${numero(s.fama)} · produtos feitos valem +${s.bonus}%` : 'Dê um nome: o que é feito ganha fama e vale mais', botao(s.marca ? 'Mudar' : 'Criar', 'marca', () => o.industria.ver('marca'), !s.marca));
    if (s.marca) marca.querySelector('.icone')!.replaceWith(selo(s.marca, 'icone'));
    linhas.push(marca);
  }
  for (const f of s.fabricas) {
    const tipo = f.fabrica.tipo;
    const uma = linha(tipo, `${NOME_DA_FABRICA[tipo]} · nível ${f.fabrica.nivel + 1}`, dizerDaFabrica(f), botao('Abrir', `abrir-${tipo}`, () => o.industria.abrir(tipo)));
    if (f.motivo !== 'andando') uma.querySelector('.ganho span')!.classList.add('parado');
    linhas.push(uma);
  }
  for (const { tipo, preco, falta } of s.ofertas) {
    comprar.push(
      falta
        ? linha(tipo, NOME_DA_FABRICA[tipo], FAZ[tipo], el('span', { class: 'completo' }, `Precisa de ${minusculo(falta)}`))
        : linha(tipo, NOME_DA_FABRICA[tipo], FAZ[tipo], botaoDePreco(preco, `Pôr ${NOME_DA_FABRICA[tipo].toLowerCase()}`, o, () => o.industria.por(tipo))),
    );
  }
  return { cuidar: linhas, comprar };
}

// ---------------------------------------------------------------- painel de uma fábrica
export function painelDaFabrica(tipo: IdFabrica, o: OpcoesDoPainel): HTMLElement | null {
  const s = o.regras.situacaoDaIndustria(o.estado)?.fabricas.find((f) => f.fabrica.tipo === tipo);
  if (!s) return null;
  const { fabrica, porVez } = s;
  const partes: HTMLElement[] = [el('p', { class: 'gargalo' + (s.motivo === 'andando' ? '' : ' parado'), id: 'estado-da-fabrica' }, dizerDaFabrica(s))];
  const receitas = o.regras.receitasDe(tipo).map((r) => o.regras.fichaDaReceita(o.estado, r));
  const reservar = (valor: number | null) => void o.industria.fazer({ tipo: 'reservarFabrica', em: o.hora(), fabrica: tipo, reserva: valor });

  if (fabrica.reserva === null) {
    const usa = [...new Set(receitas.flatMap((r) => r.usa.flatMap((u) => [u.produto, ...u.outros])))];
    const resposta = (valor: number, nome: string, classe: string) =>
      el('button', { type: 'button', class: classe, 'data-reserva': String(valor), 'data-foco': `reserva ${valor}`, aoClicar: () => reservar(valor) }, nome);
    partes.push(
      el('h3', { class: 'pergunta' }, 'O que pode usar do paiol?'),
      el('p', { class: 'salario', id: 'estoque' }, `No paiol: ${usa.map((p) => `${minusculo(p)} ${numero(o.estado.negocio?.paiol[p] ?? 0)}`).join(' · ')}`),
      el(
        'div',
        { class: 'respostas', role: 'group', 'aria-label': 'O que pode usar' },
        resposta(20, 'Usar, deixando 20 guardados', 'forte resposta'),
        resposta(0, 'Usar tudo o que houver', 'trocar resposta'),
        resposta(50, 'Usar, deixando 50 guardados', 'trocar resposta'),
      ),
    );
  }

  for (const r of receitas) {
    const usa = r.usa.map((u) => `${u.quanto} ${minusculo(u.produto)}${u.outros.length ? ` (ou ${u.outros.map(minusculo).join(', ')})` : ''}, tem ${numero(u.tem)}`).join(' + ');
    const mais = botao(`+${porVez}`, `fazer-${r.receita}`, () => void o.industria.fazer({ tipo: 'fazerNaFabrica', em: o.hora(), receita: r.receita, vezes: porVez }), fabrica.reserva !== null);
    mais.setAttribute('aria-label', `Pôr mais ${porVez} de ${minusculo(r.receita)} na fila`);
    const uma = linha(iconeDoProduto(r.receita), `${nomeDoProduto(r.receita)} · vende por ${numero(r.venda)}`, `Usa ${usa}. Cru valeria ${numero(r.cru)}`, mais);
    uma.dataset['receita'] = r.receita;
    partes.push(uma);
  }

  if (fabrica.fila.length) {
    partes.push(
      el(
        'div',
        { class: 'fila', role: 'group', 'aria-label': 'Fila' },
        el('strong', {}, 'Na fila'),
        ...fabrica.fila.map((p, posicao) =>
          el(
            'button',
            { type: 'button', class: 'na-fila', 'data-foco': `fila-${posicao}`, 'data-fila': posicao, 'aria-label': `Tirar ${p.vezes} de ${minusculo(p.receita)} da fila`, aoClicar: () => void o.industria.fazer({ tipo: 'tirarDaFila', em: o.hora(), fabrica: tipo, posicao }) },
            icone(iconeDoProduto(p.receita)),
            numero(p.vezes),
            el('i', { 'aria-hidden': 'true' }, '×'),
          ),
        ),
      ),
    );
  }
  partes.push(el('p', { class: 'salario' }, `Faz até ${numero(porVez)} de cada vez, em ${duracao(s.dura)}. ${o.estado.gente?.ajudantes.some((a) => a.funcao === 'fabrica') ? 'O ajudante põe na fila o que rende mais.' : 'Um ajudante na função Fábrica enche a fila sozinho.'}`));

  if (fabrica.reserva !== null) {
    const escolha = (valor: number | null, nome: string) =>
      el('button', { type: 'button', class: 'escolha', 'data-reserva': String(valor), 'data-foco': `reserva ${valor}`, 'aria-pressed': String(fabrica.reserva === valor), aoClicar: () => reservar(valor) }, el('span', {}, nome));
    partes.push(
      el('p', { class: 'salario' }, 'Deixe sempre guardado no paiol, de cada coisa:'),
      el('div', { class: 'escolhas', role: 'group', 'aria-label': 'Reserva' }, escolha(null, 'Não usar'), ...RESERVAS_DA_FABRICA.map((r) => escolha(r, r === 0 ? 'Nada' : String(r)))),
    );
  }
  partes.push(
    linha('melhorar', `Aumentar · nível ${fabrica.nivel + 2}`, `Faz ${numero(s.porVezDepois)} de cada vez, no mesmo tempo`, botaoDePreco(s.precoDoNivel, `Aumentar ${NOME_DA_FABRICA[tipo].toLowerCase()}`, o, () => o.industria.comprar({ tipo: 'melhorarFabrica', em: o.hora(), fabrica: tipo }, `${NOME_DA_FABRICA[tipo]}: agora faz ${numero(s.porVezDepois)} de cada vez.`))),
    el('div', { class: 'dupla' }, botao('Mudar de lugar', 'mudar-fabrica', () => o.industria.por(tipo)), botao('Vender pela metade', 'vender-fabrica', () => o.industria.vender(tipo))),
  );
  return moldura(`${NOME_DA_FABRICA[tipo]} · nível ${fabrica.nivel + 1}`, o, ...partes);
}

// ---------------------------------------------------------------- marca
const NOME_DO_DESENHO: Record<IdDesenhoDaMarca, string> = { folha: 'Folha', sol: 'Sol', galinha: 'Galinha', vaca: 'Vaca', flor: 'Flor', trevo: 'Trevo', estrela: 'Estrela', coracao: 'Coração' };
const NOME_DA_COR = ['Vermelho', 'Azul', 'Verde', 'Amarelo', 'Roxo', 'Turquesa', 'Rosa', 'Marrom'] as const;

export function painelDaMarca(o: OpcoesDoPainel): HTMLElement | null {
  const s = o.regras.situacaoDaIndustria(o.estado);
  if (!s || (!s.fabricas.length && !s.marca)) return null;
  const { marca } = s;
  const mudar = (mudou: Partial<Marca>) => void o.industria.fazer({ tipo: 'porMarca', em: o.hora(), nome: marca?.nome ?? '', cor: marca?.cor ?? 0, desenho: marca?.desenho ?? 'folha', ...mudou });
  const nomear = () => o.industria.renomear(marca?.nome ?? '', LETRAS_DA_MARCA, (nome) => mudar({ nome }));
  if (!marca) {
    return moldura('Sua marca', o, linha('marca', 'Dê um nome à sua marca', 'Aparece na porteira, no caminhão e nos potes. Dá para trocar quando quiser', botao('Dar nome', 'nome-da-marca', nomear, true)));
  }
  // O pote com o rótulo: é assim que ela vai para os vizinhos.
  const pote = el('div', { class: 'amostra' }, el('span', { class: 'pote' }, icone('geleia'), selo(marca)), el('strong', { id: 'nome-na-amostra' }, marca.nome), botao('Trocar o nome', 'nome-da-marca', nomear));
  const cores = Array.from({ length: CORES_DA_MARCA }, (_, cor) => {
    const b = el('button', { type: 'button', class: 'escolha cor', 'data-foco': `cor-${cor}`, 'data-cor': cor, 'aria-label': NOME_DA_COR[cor]!, 'aria-pressed': String(cor === marca.cor), aoClicar: () => mudar({ cor }) }, el('i', {}));
    (b.firstElementChild as HTMLElement).style.background = COR_DA_MARCA[cor]!;
    return b;
  });
  const desenhos = DESENHOS_DA_MARCA.map((desenho) => el('button', { type: 'button', class: 'escolha', 'data-foco': `desenho-${desenho}`, 'data-desenho': desenho, 'aria-label': NOME_DO_DESENHO[desenho], 'aria-pressed': String(desenho === marca.desenho), aoClicar: () => mudar({ desenho }) }, selo({ cor: marca.cor, desenho })));
  return moldura(
    'Sua marca',
    o,
    pote,
    el('div', { class: 'escolhas oito', role: 'group', 'aria-label': 'Cor' }, ...cores),
    el('div', { class: 'escolhas oito', role: 'group', 'aria-label': 'Desenho' }, ...desenhos),
    el('div', { class: 'nivel', id: 'fama' }, icone('estrela'), el('strong', {}, `Fama ${numero(s.fama)}`), el('span', { class: 'trilho' }, el('i', { class: 'enchimento', style: `width:${Math.round(Math.min(1, s.fama / Math.max(1, s.proximo)) * 100)}%` }))),
    el('p', { class: 'salario' }, `Os produtos feitos valem +${s.bonus}%. Vender o que sai das fábricas dá fama, e ela nunca cai. Faltam ${numero(Math.max(0, s.proximo - s.fama))} para +${s.bonus + 1}%.`),
  );
}

// ---------------------------------------------------------------- produção
/** A frase da trava, e o botão que leva até ela. */
function travaDa(cadeia: Cadeia, o: OpcoesDoPainel): { texto: string; botao: HTMLElement } | null {
  if (cadeia.trava === null) return null;
  const passo = cadeia.passos[cadeia.trava]!;
  const { fabrica, produto, motivo } = passo;
  const chave = `ir-${cadeia.passos.at(-1)!.produto}`;
  if (!fabrica) return { texto: `Falta ${minusculo(produto)}: plante ou guarde mais`, botao: botao('Ir', chave, () => o.industria.irAoCampo(produto), true) };
  const nome = NOME_DA_FABRICA[fabrica];
  if (motivo === 'semFabrica') return { texto: `Falta a fábrica: ${nome.toLowerCase()}`, botao: botao('Ver', chave, () => o.industria.aba(), true) };
  const texto = { escolher: `${nome}: diga o que pode usar`, semFila: `${nome} sem nada na fila de ${minusculo(produto)}`, falta: `${nome}: falta ingrediente`, guardado: `${nome}: o ingrediente é de um pedido`, paiolCheio: 'Paiol cheio', pouco: `Falta ${minusculo(produto)}: faça mais`, naoProduz: '', andando: '' }[motivo];
  return { texto, botao: botao('Abrir', chave, () => o.industria.abrir(fabrica), true) };
}

export function painelDaProducao(o: OpcoesDoPainel): HTMLElement | null {
  const cadeias = o.regras.cadeias(o.estado);
  if (!cadeias.length) return null;
  const passo = (p: PassoDaCadeia, trava: boolean) =>
    el('span', { class: 'passo' + (trava ? ' trava' : p.motivo === 'andando' ? ' anda' : ''), title: nomeDoProduto(p.produto) }, icone(iconeDoProduto(p.produto)), el('small', {}, numero(p.tem)));
  return moldura(
    'Produção',
    o,
    el('p', { class: 'salario' }, 'Do campo ao pote, com o que há de cada um no paiol. Em vermelho, o que está segurando.'),
    ...cadeias.map((c) => {
      const trava = travaDa(c, o);
      return el(
        'div',
        { class: 'cadeia', 'data-cadeia': c.passos.at(-1)!.produto },
        el('div', { class: 'passos' }, ...c.passos.flatMap((p, i) => [...(i ? [el('i', { class: 'seta', 'aria-hidden': 'true' }, '›')] : []), passo(p, i === c.trava)]), trava?.botao ?? null),
        el('div', { class: trava ? 'pe-da-cadeia parado' : 'pe-da-cadeia' }, trava ? trava.texto : 'Tudo andando'),
      );
    }),
  );
}

export const eFabrica = (o: string): o is IdFabrica => (FABRICAS as readonly string[]).includes(o);
