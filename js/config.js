// Em localhost o app lê o arquivo gerado por `npm run noticias`;
// publicado, lê a branch `dados` que a rotina do GitHub atualiza.
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

export const URL_NOTICIAS = LOCAL
  ? 'dados/noticias.json'
  : 'https://raw.githubusercontent.com/Tayyy-spec/news/dados/noticias.json';

// Leituras das fontes padrão, buscadas pela mesma rotina.
export const URL_LEITURAS = LOCAL
  ? 'dados/leituras.json'
  : 'https://raw.githubusercontent.com/Tayyy-spec/news/dados/leituras.json';

export const URL_RSS2JSON = 'https://api.rss2json.com/v1/api.json?rss_url=';
export const VALIDADE_MS = 15 * 60 * 1000;
export const TEMPO_LIMITE_MS = 15000;
