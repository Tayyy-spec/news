const CAMINHOS = ['/feed', '/rss', '/feed.xml', '/rss.xml', '/atom.xml', '/index.xml'];

export function candidatos(endereco) {
  let s = String(endereco || '').trim();
  if (!s) return [];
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
  for (const feedUrl of lista) {
    try {
      const feed = await buscarFeed(feedUrl);
      return {
        titulo: feed.titulo,
        siteUrl: feed.siteUrl || new URL(feedUrl).origin,
        feedUrl,
        itens: feed.itens,
      };
    } catch (e) {
      if (e && e.rede) throw e;
    }
  }
  throw new Error('Não achei um feed nesse site');
}
