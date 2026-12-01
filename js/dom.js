// Cria elementos sem innerHTML. `text` vira textContent; `onclick` etc. viram listeners.
export function el(tag, attrs = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [chave, valor] of Object.entries(attrs)) {
    if (chave === 'class') no.className = valor;
    else if (chave === 'text') no.textContent = valor;
    else if (chave.startsWith('on')) no.addEventListener(chave.slice(2), valor);
    else if (valor === true) no.setAttribute(chave, '');
    else if (valor !== false && valor != null) no.setAttribute(chave, valor);
  }
  for (const filho of filhos) if (filho) no.append(filho);
  return no;
}

export function linkExterno(url, attrs, ...filhos) {
  return el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', ...attrs }, ...filhos);
}

// opcoes: [{ id, nome }]
export function chips(nav, opcoes, ativo, aoEscolher) {
  nav.replaceChildren(
    ...opcoes.map((o) =>
      el('button', {
        type: 'button',
        class: 'chip' + (o.id === ativo ? ' ativo' : ''),
        'aria-pressed': String(o.id === ativo),
        text: o.nome,
        onclick: () => aoEscolher(o.id),
      })
    )
  );
}

export function vazio(lista, texto, extra) {
  lista.replaceChildren(el('li', { class: 'vazio' }, el('p', { text: texto }), extra));
}
