import { VALIDADE_MS } from './config.js';
import { chaveFeed } from './store.js';
import { buscarFeed } from './rss2json.js';
import { tempoRelativo } from './tempo.js';
import { el, linkExterno, chips, vazio } from './dom.js';

export function criarTelaLeituras({ store, aviso, limparAviso, irPara }) {
  const nav = document.getElementById('filtro');
  const lista = document.getElementById('lista-leituras');
  let filtro = 'todas';
  let buscando = null;

  // Junta os itens salvos das fontes escolhidas, do mais novo ao mais antigo.
  // Datas são ISO, então ordenar como texto funciona; sem data ('') vai para o fim.
  function itens(fontes) {
    const todos = [];
    for (const f of fontes) {
      if (filtro !== 'todas' && f.id !== filtro) continue;
      const c = store.cache(chaveFeed(f.feedUrl));
      if (c) for (const i of c.itens) todos.push({ ...i, fonte: f.titulo });
    }
    return todos.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  }

  function cartao(i) {
    const meta = [i.fonte, tempoRelativo(i.data)].filter(Boolean).join(' · ');
    return el('li', { class: 'item' },
      linkExterno(i.link, { class: 'item-link cartao' },
        el('span', { class: 'cartao-texto' },
          el('span', { class: 'item-titulo', text: i.titulo }),
          meta ? el('span', { class: 'item-meta', text: meta }) : null,
          i.trecho ? el('span', { class: 'item-trecho', text: i.trecho }) : null),
        i.imagem
          ? el('img', { class: 'cartao-img', src: i.imagem, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (ev) => ev.target.remove() })
          : null));
  }

  function desenhar() {
    const fontes = store.fontes();
    if (!fontes.length) {
      nav.replaceChildren();
      vazio(lista, 'Você ainda não cadastrou nenhuma fonte.',
        el('button', { type: 'button', class: 'btn primario', text: 'Adicionar fontes', onclick: () => irPara('fontes') }));
      return;
    }
    if (filtro !== 'todas' && !fontes.some((f) => f.id === filtro)) filtro = 'todas';
    chips(nav, [{ id: 'todas', nome: 'Todas' }, ...fontes.map((f) => ({ id: f.id, nome: f.titulo }))], filtro, (id) => {
      filtro = id;
      window.scrollTo(0, 0);
      desenhar();
    });
    const visiveis = itens(fontes);
    if (!visiveis.length) {
      vazio(lista, buscando ? 'Carregando…' : 'Nenhum texto por enquanto.');
      return;
    }
    lista.replaceChildren(...visiveis.map(cartao));
  }

  // forcar=true busca todas as fontes; false só as que estão vencidas ou sem cache.
  function buscar(forcar) {
    if (buscando) return buscando;
    const alvo = store.fontes().filter((f) => {
      if (forcar) return true;
      const c = store.cache(chaveFeed(f.feedUrl));
      return !c || Date.now() - c.buscadoEm > VALIDADE_MS;
    });
    if (!alvo.length) return Promise.resolve();
    const falhas = [];
    buscando = Promise.all(
      alvo.map(async (f) => {
        try {
          const feed = await buscarFeed(f.feedUrl);
          store.salvarCache(chaveFeed(f.feedUrl), feed.itens);
        } catch {
          falhas.push(f.titulo);
        }
        desenhar();
      })
    ).then(() => {
      buscando = null;
      const denovo = () => buscar(true);
      if (!falhas.length) limparAviso();
      else if (navigator.onLine === false) aviso('Você está sem internet. Mostrando o que estava salvo.', 'Tentar de novo', denovo);
      else if (falhas.length === alvo.length) aviso('Não consegui atualizar agora.', 'Tentar de novo', denovo);
      else aviso('Não consegui atualizar: ' + falhas.join(', ') + '.', 'Tentar de novo', denovo);
      desenhar();
    });
    desenhar();
    return buscando;
  }

  return {
    mostrar() { desenhar(); buscar(false); },
    atualizar() { return buscar(true); },
  };
}
