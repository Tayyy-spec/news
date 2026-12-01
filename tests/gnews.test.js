import test from 'node:test';
import assert from 'node:assert/strict';
import { lerGoogleNews } from '../js/gnews.js';
import { SECOES } from '../js/secoes.js';

const XML = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Principais</title>
<item><title>Estudo aponta falhas &amp; acertos - Poder360</title><link>https://news.google.com/rss/articles/ABC?oc=5&amp;x=1</link><guid isPermaLink="false">ABC</guid><pubDate>Tue, 01 Dec 2026 09:06:17 GMT</pubDate><description>&lt;a href="x"&gt;y&lt;/a&gt;</description><source url="https://www.poder360.com.br">Poder360</source></item>
<item><title><![CDATA[Título sem veículo no fim]]></title><link>https://news.google.com/rss/articles/DEF</link><pubDate>data ruim</pubDate><source url="https://g1.globo.com">G1</source></item>
<item><title>Sem link - G1</title><source url="https://g1.globo.com">G1</source></item>
</channel></rss>`;

test('lê itens, limpa o veículo do título e decodifica o link', () => {
  const itens = lerGoogleNews(XML);
  assert.equal(itens.length, 2);
  assert.deepEqual(itens[0], {
    id: 'ABC',
    titulo: 'Estudo aponta falhas & acertos',
    link: 'https://news.google.com/rss/articles/ABC?oc=5&x=1',
    data: '2026-12-01T09:06:17.000Z',
    fonte: 'Poder360',
  });
});

test('aceita CDATA, usa o link como id e deixa data inválida vazia', () => {
  const item = lerGoogleNews(XML)[1];
  assert.equal(item.titulo, 'Título sem veículo no fim');
  assert.equal(item.id, 'https://news.google.com/rss/articles/DEF');
  assert.equal(item.data, '');
  assert.equal(item.fonte, 'G1');
});

test('resposta que não é RSS lança erro', () => {
  assert.throws(() => lerGoogleNews('<html><body>bloqueado</body></html>'), /não é um feed/);
  assert.throws(() => lerGoogleNews(''), /não é um feed/);
});

test('SECOES tem nove seções com URL do Google News Brasil', () => {
  assert.equal(SECOES.length, 9);
  assert.equal(SECOES[0].id, 'principais');
  assert.equal(SECOES[0].url, 'https://news.google.com/rss?hl=pt-BR&gl=BR&ceid=BR:pt-419');
  for (const s of SECOES) {
    assert.ok(s.url.startsWith('https://news.google.com/rss'), s.id);
    assert.ok(s.url.endsWith('?hl=pt-BR&gl=BR&ceid=BR:pt-419'), s.id);
  }
  assert.equal(new Set(SECOES.map((s) => s.id)).size, 9);
});
