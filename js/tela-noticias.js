import { SECOES } from './secoes.js';
import { URL_NOTICIAS, VALIDADE_MS, TEMPO_LIMITE_MS } from './config.js';
import { chaveSecao } from './store.js';
import { tempoRelativo } from './tempo.js';
import { urlSegura } from './texto.js';
import { el, linkExterno, chips, vazio } from './dom.js';

const valido = (i) => i && typeof i.titulo === 'string' && i.titulo && urlSegura(i.link);

export function criarTelaNoticias({ store, aviso, limparAviso }) {
  const nav = document.getElementById('secoes');
  const lista = document.getElementById('lista-noticias');
  const salva = store.secao();
  let atual = SECOES.some((s) => s.id === salva) ? salva : SECOES[0].id;
  let buscando = null;

  function linha(i) {
    const meta = [i.fonte, tempoRelativo(i.data)].filter(Boolean).join(' · ');
    return el('li', { class: 'item' },
      linkExterno(i.link, { class: 'item-link' },
        el('span', { class: 'item-titulo', text: i.titulo }),
        meta ? el('span', { class: 'item-meta', text: meta }) : null));
  }

  function desenhar() {
    chips(nav, SECOES, atual, (id) => {
      atual = id;
      store.salvarSecao(id);
      window.scrollTo(0, 0);
      mostrar();
    });
    const c = store.cache(chaveSecao(atual));
    if (!c || !c.itens.length) {
      vazio(lista, buscando ? 'Carregando…' : 'Nenhuma manchete por enquanto.');
      return;
    }
    lista.replaceChildren(...c.itens.map(linha));
  }

  function atualizar() {
    if (buscando) return buscando;
    buscando = (async () => {
      try {
        const r = await fetch(URL_NOTICIAS, { cache: 'no-store', signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const dados = await r.json();
        const secoes = (dados && dados.secoes) || {};
        for (const s of SECOES) {
          if (Array.isArray(secoes[s.id])) store.salvarCache(chaveSecao(s.id), secoes[s.id].filter(valido));
        }
        limparAviso();
      } catch {
        aviso(
          navigator.onLine === false
            ? 'Você está sem internet. Mostrando o que estava salvo.'
            : 'Não consegui atualizar agora.',
          'Tentar de novo',
          atualizar
        );
      } finally {
        buscando = null;
        desenhar();
      }
    })();
    desenhar();
    return buscando;
  }

  function mostrar() {
    desenhar();
    const c = store.cache(chaveSecao(atual));
    if (!c || Date.now() - c.buscadoEm > VALIDADE_MS) atualizar();
  }

  return { mostrar, atualizar };
}
