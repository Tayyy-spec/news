import { chaveFeed } from './store.js';
import { buscarFeed } from './rss2json.js';
import { descobrirFeed } from './descobrir.js';
import { el } from './dom.js';

export function criarTelaFontes({ store }) {
  const form = document.getElementById('form-fonte');
  const campo = document.getElementById('campo-fonte');
  const botao = document.getElementById('botao-fonte');
  const msg = document.getElementById('msg-fonte');
  const lista = document.getElementById('lista-fontes');
  const arquivo = document.getElementById('arquivo-importar');

  function dizer(texto, erro = false) {
    msg.textContent = texto;
    msg.classList.toggle('erro', erro);
  }

  function desenhar() {
    const fontes = store.fontes();
    if (!fontes.length) {
      lista.replaceChildren(el('li', { class: 'vazio' }, el('p', { text: 'Nenhuma fonte ainda. Cole acima o endereço de um Substack, site ou subreddit.' })));
      return;
    }
    lista.replaceChildren(
      ...fontes.map((f) =>
        el('li', { class: 'fonte' },
          el('span', { class: 'fonte-texto' },
            el('span', { class: 'fonte-nome', text: f.titulo }),
            el('span', { class: 'fonte-url', text: [f.categoria, f.siteUrl || f.feedUrl].filter(Boolean).join(' · ') })),
          el('button', {
            type: 'button',
            class: 'btn perigo',
            text: 'Remover',
            'aria-label': 'Remover ' + f.titulo,
            onclick: () => {
              if (!confirm('Remover "' + f.titulo + '" das suas fontes?')) return;
              store.removerFonte(f.id);
              dizer('Removida: ' + f.titulo);
              desenhar();
            },
          })))
    );
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (botao.disabled) return;
    botao.disabled = true;
    dizer('Procurando o feed…');
    try {
      const achado = await descobrirFeed(campo.value, buscarFeed);
      const nova = store.adicionarFonte(achado);
      if (!nova) {
        dizer('Essa fonte já está na sua lista.');
      } else {
        store.salvarCache(chaveFeed(achado.feedUrl), achado.itens);
        campo.value = '';
        dizer('Adicionada: ' + achado.titulo);
      }
    } catch (e) {
      dizer(e.message, true);
    } finally {
      botao.disabled = false;
      desenhar();
    }
  });

  document.getElementById('exportar').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([store.exportar()], { type: 'application/json' }));
    const a = el('a', { href: url, download: 'fontes.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  document.getElementById('importar').addEventListener('click', () => arquivo.click());

  arquivo.addEventListener('change', async () => {
    const f = arquivo.files && arquivo.files[0];
    arquivo.value = '';
    if (!f) return;
    try {
      const n = store.importar(await f.text());
      dizer(n === 0 ? 'Nenhuma fonte nova no arquivo.' : n === 1 ? '1 fonte adicionada.' : n + ' fontes adicionadas.');
    } catch (e) {
      dizer(e.message, true);
    }
    desenhar();
  });

  return {
    mostrar() { dizer(''); desenhar(); },
    atualizar() {},
  };
}
