import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizar, buscarFeed } from '../js/rss2json.js';

const RESPOSTA = {
  status: 'ok',
  feed: { url: 'https://blog.com/feed', title: 'Meu &amp; Blog', link: 'https://blog.com/' },
  items: [
    {
      title: 'Primeiro <i>texto</i>',
      pubDate: '2026-12-01 07:10:51',
      link: 'https://blog.com/p/um',
      guid: 'guid-1',
      thumbnail: '',
      description: '<p>Uma descrição com tamanho suficiente para virar o trecho.</p>',
      content: '<p>Conteúdo</p><img src="https://blog.com/no-conteudo.png">',
      enclosure: { link: 'https://blog.com/anexo.png', type: 'image/png' },
    },
    {
      title: 'Segundo',
      pubDate: '',
      link: 'https://blog.com/p/dois',
      guid: '',
      thumbnail: 'https://blog.com/mini.png',
      description: '...',
      content: '<p>O conteúdo entra quando a descrição é curta demais.</p>',
      enclosure: {},
    },
    { title: 'Link ruim', link: 'javascript:alert(1)', pubDate: '', description: '', content: '' },
  ],
};

test('normalizar monta título, site e itens', () => {
  const f = normalizar(RESPOSTA, 'https://blog.com/feed');
  assert.equal(f.titulo, 'Meu & Blog');
  assert.equal(f.siteUrl, 'https://blog.com/');
  assert.equal(f.itens.length, 2);
  assert.deepEqual(f.itens[0], {
    id: 'guid-1',
    titulo: 'Primeiro texto',
    link: 'https://blog.com/p/um',
    data: '2026-12-01T07:10:51.000Z',
    fonte: 'Meu & Blog',
    trecho: 'Uma descrição com tamanho suficiente para virar o trecho.',
    imagem: 'https://blog.com/anexo.png',
  });
});

test('normalizar usa miniatura, link como id e conteúdo quando a descrição é curta', () => {
  const item = normalizar(RESPOSTA, 'https://blog.com/feed').itens[1];
  assert.equal(item.id, 'https://blog.com/p/dois');
  assert.equal(item.data, '');
  assert.equal(item.imagem, 'https://blog.com/mini.png');
  assert.equal(item.trecho, 'O conteúdo entra quando a descrição é curta demais.');
});

test('normalizar: post do Reddit usa o texto do post e nunca o link "Comments"', () => {
  const reddit = (content) => ({
    status: 'ok',
    feed: { title: 'Sub', link: 'https://www.reddit.com/r/brasil' },
    items: [{ title: 'Post', link: 'https://www.reddit.com/r/brasil/comments/1/post/', pubDate: '', thumbnail: '', description: '<a href="https://www.reddit.com/r/brasil/comments/1/post/">Comments</a>', content }],
  });
  const comTexto = normalizar(reddit('<!-- SC_OFF --><div class="md"><p>Nunca julgue pela imagem.</p></div><!-- SC_ON -->'), 'u');
  assert.equal(comTexto.itens[0].trecho, 'Nunca julgue pela imagem.');
  assert.equal(normalizar(reddit(''), 'u').itens[0].trecho, '');
  assert.equal(normalizar(reddit('<a href="https://www.reddit.com/r/brasil/comments/1/post/">Comments</a>'), 'u').itens[0].trecho, '');
});

test('normalizar cai na primeira imagem do conteúdo', () => {
  const r = structuredClone(RESPOSTA);
  r.items[0].enclosure = {};
  assert.equal(normalizar(r, 'u').itens[0].imagem, 'https://blog.com/no-conteudo.png');
});

test('normalizar usa o endereço quando o feed não tem título', () => {
  const r = structuredClone(RESPOSTA);
  r.feed.title = '';
  assert.equal(normalizar(r, 'https://blog.com/feed').titulo, 'https://blog.com/feed');
});

test('normalizar recusa resposta de erro', () => {
  assert.throws(() => normalizar({ status: 'error', message: 'x' }, 'u'), /Feed não encontrado/);
  assert.throws(() => normalizar(null, 'u'), /Feed não encontrado/);
});

test('buscarFeed chama o serviço com a URL codificada', async () => {
  let chamada = '';
  const fetchFalso = async (url) => {
    chamada = url;
    return { status: 200, json: async () => RESPOSTA };
  };
  const f = await buscarFeed('https://blog.com/feed?a=1&b=2', fetchFalso);
  assert.equal(chamada, 'https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fblog.com%2Ffeed%3Fa%3D1%26b%3D2');
  assert.equal(f.itens.length, 2);
});

test('buscarFeed marca falha de conexão como erro de rede', async () => {
  const e = await buscarFeed('https://blog.com/feed', async () => { throw new TypeError('Failed to fetch'); }).catch((x) => x);
  assert.equal(e.rede, true);
});

test('buscarFeed marca limite de uso como erro de rede', async () => {
  const e = await buscarFeed('https://blog.com/feed', async () => ({ status: 429, json: async () => ({}) })).catch((x) => x);
  assert.equal(e.rede, true);
});

test('buscarFeed com feed inexistente não é erro de rede', async () => {
  const resposta = { status: 422, json: async () => ({ status: 'error', message: 'Cannot download' }) };
  const e = await buscarFeed('https://blog.com/nada', async () => resposta).catch((x) => x);
  assert.match(e.message, /Feed não encontrado/);
  assert.notEqual(e.rede, true);
});
