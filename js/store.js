const P = 'noticias.';
export const MAX_ITENS = 50;
export const chaveFeed = (feedUrl) => 'feed.' + feedUrl;
export const chaveSecao = (id) => 'secao.' + id;

const ehHttp = (v) => typeof v === 'string' && /^https?:\/\//i.test(v);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function criarStore(storage) {
  function ler(chave, padrao) {
    try {
      const v = JSON.parse(storage.getItem(P + chave));
      return v ?? padrao;
    } catch {
      return padrao;
    }
  }

  function chavesDeCache() {
    const lista = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(P + 'cache.')) lista.push(k);
    }
    return lista;
  }

  // Se o armazenamento estiver cheio, apaga caches (do mais antigo ao mais novo)
  // até caber. Só caches são apagados: as fontes nunca.
  function gravar(chave, valor) {
    const completa = P + chave;
    const texto = JSON.stringify(valor);
    try {
      storage.setItem(completa, texto);
      return true;
    } catch {}
    const antigos = chavesDeCache()
      .filter((k) => k !== completa)
      .map((k) => {
        let quando = 0;
        try { quando = JSON.parse(storage.getItem(k)).buscadoEm || 0; } catch {}
        return { k, quando };
      })
      .sort((a, b) => a.quando - b.quando);
    for (const { k } of antigos) {
      storage.removeItem(k);
      try {
        storage.setItem(completa, texto);
        return true;
      } catch {}
    }
    return false;
  }

  function fontes() {
    const lista = ler('fontes', []);
    return Array.isArray(lista) ? lista : [];
  }

  // Grava as fontes padrão só na primeira vez que o app abre neste aparelho.
  // Depois disso a lista é da usuária: se ela apagar tudo, continua vazia.
  function semear(padrao) {
    if (storage.getItem(P + 'fontes') !== null) return false;
    return gravar('fontes', padrao.map((f) => ({ id: novoId(), titulo: f.titulo, siteUrl: f.siteUrl, feedUrl: f.feedUrl })));
  }

  function tema() {
    const t = ler('tema', '');
    return typeof t === 'string' ? t : '';
  }

  function salvarTema(t) {
    gravar('tema', t);
  }

  function adicionarFonte({ titulo, siteUrl, feedUrl }) {
    const lista = fontes();
    if (lista.some((f) => f.feedUrl === feedUrl || (siteUrl && f.siteUrl === siteUrl))) return null;
    const fonte = { id: novoId(), titulo, siteUrl, feedUrl };
    lista.push(fonte);
    if (!gravar('fontes', lista)) throw new Error('Sem espaço para salvar');
    return fonte;
  }

  function removerFonte(id) {
    const lista = fontes();
    const fonte = lista.find((f) => f.id === id);
    if (!fonte) return;
    gravar('fontes', lista.filter((f) => f.id !== id));
    storage.removeItem(P + 'cache.' + chaveFeed(fonte.feedUrl));
  }

  function cache(chave) {
    const c = ler('cache.' + chave, null);
    return c && Array.isArray(c.itens) ? c : null;
  }

  function salvarCache(chave, itens, agora = Date.now()) {
    return gravar('cache.' + chave, { buscadoEm: agora, itens: itens.slice(0, MAX_ITENS) });
  }

  function secao() {
    const s = ler('secao', '');
    return typeof s === 'string' ? s : '';
  }

  function salvarSecao(id) {
    gravar('secao', id);
  }

  function exportar() {
    return JSON.stringify({ app: 'noticias', versao: 1, fontes: fontes() }, null, 2);
  }

  function importar(texto) {
    let dados;
    try {
      dados = JSON.parse(texto);
    } catch {
      throw new Error('Arquivo inválido');
    }
    if (!dados || !Array.isArray(dados.fontes)) throw new Error('Arquivo inválido');
    let adicionadas = 0;
    for (const f of dados.fontes) {
      if (!f || !ehHttp(f.feedUrl)) continue;
      const nova = adicionarFonte({
        titulo: typeof f.titulo === 'string' && f.titulo ? f.titulo : f.feedUrl,
        siteUrl: ehHttp(f.siteUrl) ? f.siteUrl : '',
        feedUrl: f.feedUrl,
      });
      if (nova) adicionadas++;
    }
    return adicionadas;
  }

  return { semear, tema, salvarTema, fontes, adicionarFonte, removerFonte, cache, salvarCache, secao, salvarSecao, exportar, importar };
}
