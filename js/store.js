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

  // Acrescenta as fontes padrão que este aparelho ainda não recebeu e devolve quantas entraram.
  // Cada fonte padrão é oferecida uma única vez: se a usuária remover, ela não volta.
  // Fontes que já estavam na lista só ganham a categoria, se ainda não tiverem.
  // `retiradas`: feeds que deixaram de ser padrão por não funcionarem; saem da lista.
  function semear(padrao, retiradas = []) {
    const guardados = ler('padroes', []);
    const vistos = new Set(Array.isArray(guardados) ? guardados : []);
    const novos = padrao.filter((f) => !vistos.has(f.feedUrl));
    const atuais = fontes();
    const lista = atuais.filter((f) => !retiradas.includes(f.feedUrl));
    if (!novos.length && lista.length === atuais.length) return 0;
    for (const url of retiradas) storage.removeItem(P + 'cache.' + chaveFeed(url));
    let adicionadas = 0;
    for (const f of novos) {
      const igual = lista.find((x) => x.feedUrl === f.feedUrl || (f.siteUrl && x.siteUrl === f.siteUrl));
      if (igual) {
        if (!igual.categoria && f.categoria) igual.categoria = f.categoria;
      } else {
        lista.push({ id: novoId(), titulo: f.titulo, siteUrl: f.siteUrl, feedUrl: f.feedUrl, categoria: f.categoria || '' });
        adicionadas++;
      }
      vistos.add(f.feedUrl);
    }
    if (!gravar('fontes', lista)) return 0;
    gravar('padroes', [...vistos]);
    return adicionadas;
  }

  function tema() {
    const t = ler('tema', '');
    return typeof t === 'string' ? t : '';
  }

  function salvarTema(t) {
    gravar('tema', t);
  }

  function adicionarFonte({ titulo, siteUrl, feedUrl, categoria }) {
    const lista = fontes();
    if (lista.some((f) => f.feedUrl === feedUrl || (siteUrl && f.siteUrl === siteUrl))) return null;
    const fonte = { id: novoId(), titulo, siteUrl, feedUrl };
    if (typeof categoria === 'string' && categoria) fonte.categoria = categoria;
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
        categoria: f.categoria,
      });
      if (nova) adicionadas++;
    }
    return adicionadas;
  }

  return { semear, tema, salvarTema, fontes, adicionarFonte, removerFonte, cache, salvarCache, secao, salvarSecao, exportar, importar };
}
