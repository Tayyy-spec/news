import { tempoRelativo } from './tempo.js';
import { el, linkExterno } from './dom.js';

// Um item de lista (manchete ou leitura): título, veículo · tempo, resumo e imagem ao lado.
// item: { titulo, link, data, fonte, trecho, imagem }
export function cartao(item) {
  const meta = [item.fonte, tempoRelativo(item.data)].filter(Boolean).join(' · ');
  return el('li', { class: 'item' },
    linkExterno(item.link, { class: 'item-link cartao' },
      el('span', { class: 'cartao-texto' },
        el('span', { class: 'item-titulo', text: item.titulo }),
        meta ? el('span', { class: 'item-meta', text: meta }) : null,
        item.trecho ? el('span', { class: 'item-trecho', text: item.trecho }) : null),
      item.imagem
        ? el('img', { class: 'cartao-img', src: item.imagem, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (ev) => ev.target.remove() })
        : null));
}
