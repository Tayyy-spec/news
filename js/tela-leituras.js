import { URL_LEITURAS, VALIDADE_MS, TEMPO_LIMITE_MS } from './config.js';
import { chaveFeed } from './store.js';
import { buscarFeed } from './rss2json.js';
import { CATEGORIAS } from './fontes-padrao.js';
import { limparItens } from './itens.js';
import { el, chips, vazio } from './dom.js';
import { cartao } from './cartao.js';

const POR_PAGINA = 60;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function criarTelaLeituras({ store, aviso, limparAviso, irPara }) {
  const nav = document.getElementById('filtro');
  const lista = document.getElementById('lista-leituras');
  // 'todas', 'cat:<categoria>' ou o id de uma fonte
  let filtro = 'todas';
  let mostrando = POR_PAGINA;
  let buscando = null;

  function passa(fonte) {
    if (filtro === 'todas') return true;
    if (filtro.startsWith('cat:')) return fonte.categoria === filtro.slice(4);
    return fonte.id === filtro;
  }

  // Junta os itens salvos das fontes escolhidas, do mais novo ao mais antigo.
  // Datas são ISO, então ordenar como texto funciona; sem data ('') vai para o fim.
  function itens(fontes) {
    const todos = [];
    for (const f of fontes) {
      if (!passa(f)) continue;
      const c = store.cache(chaveFeed(f.feedUrl));
      if (c) for (const i of c.itens) todos.push({ ...i, fonte: f.titulo });
    }
    return todos.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  }

  // Todas, depois as categorias que têm alguma fonte, depois cada fonte.
  function opcoes(fontes) {
    const categorias = CATEGORIAS.filter((c) => fontes.some((f) => f.categoria === c));
    return [
      { id: 'todas', nome: 'Todas' },
      ...categorias.map((c) => ({ id: 'cat:' + c, nome: c })),
      ...fontes.map((f) => ({ id: f.id, nome: f.titulo })),
    ];
  }

  function desenhar() {
    const fontes = store.fontes();
    if (!fontes.length) {
      nav.replaceChildren();
      vazio(lista, 'Você ainda não cadastrou nenhuma fonte.',
        el('button', { type: 'button', class: 'btn primario', text: 'Adicionar fontes', onclick: () => irPara('fontes') }));
      return;
    }
    const lista_ = opcoes(fontes);
    if (!lista_.some((o) => o.id === filtro)) filtro = 'todas';
    const rolagem = nav.scrollLeft;
    chips(nav, lista_, filtro, (id) => {
      filtro = id;
      mostrando = POR_PAGINA;
      window.scrollTo(0, 0);
      desenhar();
    });
    nav.scrollLeft = rolagem;
    const visiveis = itens(fontes);
    if (!visiveis.length) {
      vazio(lista, buscando ? 'Carregando…' : 'Nenhum texto por enquanto.');
      return;
    }
    const cartoes = visiveis.slice(0, mostrando).map(cartao);
    if (visiveis.length > mostrando) {
      cartoes.push(el('li', { class: 'vazio' },
        el('button', { type: 'button', class: 'btn', text: 'Mostrar mais', onclick: () => { mostrando += POR_PAGINA; desenhar(); } })));
    }
    lista.replaceChildren(...cartoes);
  }

  // Fontes padrão: a rotina do GitHub já deixou tudo pronto em um arquivo só.
  // Devolve as fontes que não estavam no arquivo (as que a usuária cadastrou por conta própria).
  async function buscarDoArquivo(alvo) {
    const r = await fetch(URL_LEITURAS, { cache: 'no-store', signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const dados = await r.json();
    const feeds = (dados && dados.feeds) || {};
    const fora = [];
    for (const f of alvo) {
      const itensDoFeed = Object.hasOwn(feeds, f.feedUrl) ? limparItens(feeds[f.feedUrl]) : [];
      if (itensDoFeed.length) store.salvarCache(chaveFeed(f.feedUrl), itensDoFeed);
      else fora.push(f);
    }
    return fora;
  }

  // Demais fontes: uma por vez pelo rss2json, que bloqueia quem pede muitos feeds de uma vez.
  async function buscarUmaAUma(fontes, falhas) {
    for (const f of fontes) {
      try {
        const feed = await buscarFeed(f.feedUrl).catch(async () => {
          await espera(1500);
          return buscarFeed(f.feedUrl);
        });
        store.salvarCache(chaveFeed(f.feedUrl), feed.itens);
      } catch {
        falhas.push(f.titulo);
      }
      desenhar();
    }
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
    buscando = (async () => {
      const falhas = [];
      let fora = alvo;
      let arquivoFalhou = false;
      try {
        fora = await buscarDoArquivo(alvo);
      } catch {
        // Sem o arquivo, só as fontes que nunca estiveram nele vão para o rss2json.
        arquivoFalhou = true;
        fora = alvo.filter((f) => !f.categoria);
      }
      desenhar();
      await buscarUmaAUma(fora, falhas);
      buscando = null;
      const denovo = () => buscar(true);
      if (navigator.onLine === false) aviso('Você está sem internet. Mostrando o que estava salvo.', 'Tentar de novo', denovo);
      else if (arquivoFalhou) aviso('Não consegui atualizar agora.', 'Tentar de novo', denovo);
      else if (falhas.length) aviso('Não consegui atualizar: ' + falhas.join(', ') + '.', 'Tentar de novo', denovo);
      else limparAviso();
      desenhar();
    })();
    desenhar();
    return buscando;
  }

  return {
    mostrar() { desenhar(); buscar(false); },
    atualizar() { return buscar(true); },
  };
}
