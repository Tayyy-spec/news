import test from 'node:test';
import assert from 'node:assert/strict';
import { criarStore, chaveFeed, chaveSecao, MAX_ITENS } from '../js/store.js';

// localStorage de mentira, com limite opcional de caracteres para simular "cheio".
function memoria(limite = Infinity) {
  const m = new Map();
  const tamanho = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem(k, v) {
      const antes = m.get(k);
      m.set(k, String(v));
      if (tamanho() > limite) {
        if (antes === undefined) m.delete(k); else m.set(k, antes);
        throw new Error('QuotaExceededError');
      }
    },
    removeItem: (k) => { m.delete(k); },
  };
}

const A = { titulo: 'Blog A', siteUrl: 'https://a.com/', feedUrl: 'https://a.com/feed' };
const B = { titulo: 'Blog B', siteUrl: 'https://b.com/', feedUrl: 'https://b.com/feed' };

test('começa vazio', () => {
  const s = criarStore(memoria());
  assert.deepEqual(s.fontes(), []);
  assert.equal(s.cache(chaveFeed(A.feedUrl)), null);
  assert.equal(s.secao(), '');
});

test('adiciona fonte com id e recusa duplicada por feed ou por site', () => {
  const s = criarStore(memoria());
  const a = s.adicionarFonte(A);
  assert.ok(a.id);
  assert.deepEqual({ ...a, id: undefined }, { ...A, id: undefined });
  assert.equal(s.adicionarFonte({ ...A, titulo: 'Outro nome' }), null);
  assert.equal(s.adicionarFonte({ titulo: 'Mesmo site', siteUrl: 'https://a.com/', feedUrl: 'https://a.com/rss' }), null);
  assert.ok(s.adicionarFonte(B));
  assert.equal(s.fontes().length, 2);
});

test('fontes sem siteUrl não contam como duplicadas entre si', () => {
  const s = criarStore(memoria());
  assert.ok(s.adicionarFonte({ titulo: 'X', siteUrl: '', feedUrl: 'https://x.com/feed' }));
  assert.ok(s.adicionarFonte({ titulo: 'Y', siteUrl: '', feedUrl: 'https://y.com/feed' }));
});

test('remover fonte apaga também o cache dela', () => {
  const s = criarStore(memoria());
  const a = s.adicionarFonte(A);
  s.salvarCache(chaveFeed(A.feedUrl), [{ id: 1 }]);
  s.removerFonte(a.id);
  assert.deepEqual(s.fontes(), []);
  assert.equal(s.cache(chaveFeed(A.feedUrl)), null);
});

test('cache guarda a hora e no máximo MAX_ITENS', () => {
  const s = criarStore(memoria());
  const itens = Array.from({ length: 70 }, (_, i) => ({ id: i }));
  assert.equal(s.salvarCache(chaveSecao('mundo'), itens, 1234), true);
  const c = s.cache(chaveSecao('mundo'));
  assert.equal(c.buscadoEm, 1234);
  assert.equal(c.itens.length, MAX_ITENS);
  assert.equal(c.itens[0].id, 0);
});

test('semear acrescenta as fontes padrão uma única vez', () => {
  const s = criarStore(memoria());
  assert.equal(s.semear([{ ...A, categoria: 'Literatura' }, B]), 2);
  assert.deepEqual(s.fontes().map((f) => f.feedUrl), [A.feedUrl, B.feedUrl]);
  assert.deepEqual(s.fontes().map((f) => f.categoria), ['Literatura', '']);
  assert.ok(s.fontes()[0].id && s.fontes()[0].id !== s.fontes()[1].id);
  assert.equal(s.semear([A, B]), 0);
  for (const f of s.fontes()) s.removerFonte(f.id);
  assert.equal(s.semear([A, B]), 0); // removidas não voltam
  assert.deepEqual(s.fontes(), []);
});

test('semear: fonte padrão nova chega a quem já usa o app, sem duplicar nem mexer nas demais', () => {
  const s = criarStore(memoria());
  s.adicionarFonte(A); // cadastrada antes de existir a lista de padrões
  s.adicionarFonte({ titulo: 'Minha', siteUrl: 'https://m.com/', feedUrl: 'https://m.com/feed' });
  assert.equal(s.semear([{ ...A, categoria: 'Humanas' }, { ...B, categoria: 'Literatura' }]), 1);
  assert.deepEqual(s.fontes().map((f) => [f.titulo, f.categoria]), [['Blog A', 'Humanas'], ['Minha', undefined], ['Blog B', 'Literatura']]);
  const C = { titulo: 'Blog C', siteUrl: 'https://c.com/', feedUrl: 'https://c.com/feed', categoria: 'Humanas' };
  assert.equal(s.semear([A, B, C]), 1); // numa versão seguinte entra só a que é nova
  assert.equal(s.fontes().length, 4);
});

test('semear retira fontes que deixaram de ser padrão, com o cache delas', () => {
  const s = criarStore(memoria());
  s.semear([A, B]);
  s.salvarCache(chaveFeed(B.feedUrl), [{ id: 1 }]);
  assert.equal(s.semear([A], [B.feedUrl]), 0);
  assert.deepEqual(s.fontes().map((f) => f.feedUrl), [A.feedUrl]);
  assert.equal(s.cache(chaveFeed(B.feedUrl)), null);
  assert.equal(s.semear([A], [B.feedUrl]), 0);
});

test('lembra o tema', () => {
  const s = criarStore(memoria());
  assert.equal(s.tema(), '');
  s.salvarTema('github');
  assert.equal(s.tema(), 'github');
});

test('lembra a seção', () => {
  const s = criarStore(memoria());
  s.salvarSecao('economia');
  assert.equal(s.secao(), 'economia');
});

test('dado corrompido é tratado como vazio', () => {
  const m = memoria();
  m.setItem('noticias.fontes', '{quebrado');
  m.setItem('noticias.cache.secao.mundo', '"texto"');
  const s = criarStore(m);
  assert.deepEqual(s.fontes(), []);
  assert.equal(s.cache(chaveSecao('mundo')), null);
});

test('exportar e importar mesclam sem duplicar', () => {
  const origem = criarStore(memoria());
  origem.adicionarFonte(A);
  origem.adicionarFonte(B);
  const destino = criarStore(memoria());
  destino.adicionarFonte(A);
  assert.equal(destino.importar(origem.exportar()), 1);
  assert.deepEqual(destino.fontes().map((f) => f.feedUrl), [A.feedUrl, B.feedUrl]);
});

test('importar ignora entradas ruins e recusa arquivo inválido', () => {
  const s = criarStore(memoria());
  const texto = JSON.stringify({ fontes: [null, { titulo: 'Sem feed' }, { feedUrl: 'javascript:x' }, { feedUrl: 'https://c.com/feed', siteUrl: 'ftp://c.com' }] });
  assert.equal(s.importar(texto), 1);
  assert.deepEqual({ ...s.fontes()[0], id: undefined }, { id: undefined, titulo: 'https://c.com/feed', siteUrl: '', feedUrl: 'https://c.com/feed' });
  assert.throws(() => s.importar('não é json'), /Arquivo inválido/);
  assert.throws(() => s.importar('{"outra":"coisa"}'), /Arquivo inválido/);
});

test('armazenamento cheio descarta o cache mais antigo e nunca as fontes', () => {
  const s = criarStore(memoria(2000));
  s.adicionarFonte(A);
  const grande = [{ titulo: 'x'.repeat(700) }];
  assert.equal(s.salvarCache('feed.um', grande, 1), true);
  assert.equal(s.salvarCache('feed.dois', grande, 2), true);
  assert.equal(s.salvarCache('feed.tres', grande, 3), true);
  assert.equal(s.cache('feed.um'), null);
  assert.ok(s.cache('feed.dois'));
  assert.ok(s.cache('feed.tres'));
  assert.equal(s.fontes().length, 1);
});

test('salvarCache devolve false quando não cabe nem depois de limpar', () => {
  const s = criarStore(memoria(100));
  assert.equal(s.salvarCache('feed.um', [{ titulo: 'x'.repeat(700) }], 1), false);
});
