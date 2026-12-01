const CAMINHOS = ['/feed', '/rss', '/feed.xml', '/rss.xml', '/atom.xml', '/index.xml'];

// Nome do subreddit em "r/brasil" ou em um endereço do Reddit; '' se não for um.
export function subreddit(endereco) {
  const s = String(endereco || '').trim();
  const m =
    /^\/?r\/([A-Za-z0-9_]{2,21})\/?$/.exec(s) ||
    /^(?:https?:\/\/)?(?:(?:www|old|new)\.)?reddit\.com\/r\/([A-Za-z0-9_]{2,21})(?:[/?#].*)?$/i.exec(s);
  return m ? m[1] : '';
}

export function candidatos(endereco) {
  let s = String(endereco || '').trim();
  if (!s) return [];
  const sub = subreddit(s);
  if (sub) return ['https://www.reddit.com/r/' + sub + '/.rss'];
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try {
    u = new URL(s);
  } catch {
    return [];
  }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return [];
  const lista = [u.href];
  for (const caminho of CAMINHOS) {
    const url = u.origin + caminho;
    if (!lista.includes(url)) lista.push(url);
  }
  return lista;
}

export async function descobrirFeed(endereco, buscarFeed) {
  const lista = candidatos(endereco);
  if (!lista.length) throw new Error('Esse endereço não parece válido');
  const sub = subreddit(endereco);
  for (const feedUrl of lista) {
    try {
      const feed = await buscarFeed(feedUrl);
      return {
        // O título do feed de um subreddit é um slogan; "r/nome" identifica melhor.
        titulo: sub ? 'r/' + sub : feed.titulo,
        siteUrl: feed.siteUrl || new URL(feedUrl).origin,
        feedUrl,
        itens: feed.itens,
      };
    } catch (e) {
      if (e && e.rede) throw e;
    }
  }
  throw new Error(sub ? 'Não achei o subreddit r/' + sub : 'Não achei um feed nesse site');
}
