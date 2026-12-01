import test from 'node:test';
import assert from 'node:assert/strict';
import { candidatos, descobrirFeed, subreddit } from '../js/descobrir.js';

test('candidatos: o endereço e depois os caminhos comuns na raiz', () => {
  assert.deepEqual(candidatos('meublog.substack.com/p/um-texto'), [
    'https://meublog.substack.com/p/um-texto',
    'https://meublog.substack.com/feed',
    'https://meublog.substack.com/rss',
    'https://meublog.substack.com/feed.xml',
    'https://meublog.substack.com/rss.xml',
    'https://meublog.substack.com/atom.xml',
    'https://meublog.substack.com/index.xml',
  ]);
});

test('candidatos não repete quando o endereço já é um caminho comum', () => {
  const lista = candidatos('  https://blog.com/feed ');
  assert.equal(lista[0], 'https://blog.com/feed');
  assert.equal(lista.filter((u) => u === 'https://blog.com/feed').length, 1);
  assert.equal(lista.length, 6);
});

test('candidatos recusa endereço inválido', () => {
  assert.deepEqual(candidatos(''), []);
  assert.deepEqual(candidatos('ftp://blog.com'), []);
  assert.deepEqual(candidatos('só palavras'), []);
  assert.deepEqual(candidatos('localhost'), []);
});

test('subreddit: aceita r/nome e endereços do Reddit', () => {
  assert.equal(subreddit('r/brasil'), 'brasil');
  assert.equal(subreddit(' /r/brasil/ '), 'brasil');
  assert.equal(subreddit('https://www.reddit.com/r/Livros/'), 'Livros');
  assert.equal(subreddit('old.reddit.com/r/brasil/top/?t=day'), 'brasil');
  assert.equal(subreddit('reddit.com'), '');
  assert.equal(subreddit('https://blog.com/r/brasil'), '');
  assert.equal(subreddit('brasil'), '');
});

test('candidatos de subreddit: só o feed do Reddit', () => {
  assert.deepEqual(candidatos('r/brasil'), ['https://www.reddit.com/r/brasil/.rss']);
  assert.deepEqual(candidatos('https://www.reddit.com/r/Livros/'), ['https://www.reddit.com/r/Livros/.rss']);
});

test('descobrirFeed de subreddit usa r/nome como título', async () => {
  const buscar = async () => ({ titulo: 'Brasil é terra indígena', siteUrl: 'https://www.reddit.com/r/brasil', itens: [] });
  const f = await descobrirFeed('r/brasil', buscar);
  assert.equal(f.titulo, 'r/brasil');
  assert.equal(f.feedUrl, 'https://www.reddit.com/r/brasil/.rss');
  await assert.rejects(descobrirFeed('r/naoexiste', async () => { throw new Error('x'); }), /Não achei o subreddit r\/naoexiste/);
});

test('descobrirFeed devolve o primeiro candidato que responde', async () => {
  const tentados = [];
  const buscar = async (url) => {
    tentados.push(url);
    if (url !== 'https://blog.com/feed') throw new Error('Feed não encontrado');
    return { titulo: 'Blog', siteUrl: 'https://blog.com/', itens: [{ id: '1' }] };
  };
  const f = await descobrirFeed('blog.com', buscar);
  assert.deepEqual(tentados, ['https://blog.com/', 'https://blog.com/feed']);
  assert.deepEqual(f, { titulo: 'Blog', siteUrl: 'https://blog.com/', feedUrl: 'https://blog.com/feed', itens: [{ id: '1' }] });
});

test('descobrirFeed usa a raiz do site quando o feed não informa o site', async () => {
  const f = await descobrirFeed('blog.com/feed', async () => ({ titulo: 'Blog', siteUrl: '', itens: [] }));
  assert.equal(f.siteUrl, 'https://blog.com');
});

test('descobrirFeed avisa quando nada responde', async () => {
  let n = 0;
  const buscar = async () => { n++; throw new Error('Feed não encontrado'); };
  await assert.rejects(descobrirFeed('blog.com', buscar), /Não achei um feed nesse site/);
  assert.equal(n, 7);
});

test('descobrirFeed para na hora em erro de rede', async () => {
  let n = 0;
  const buscar = async () => { n++; const e = new Error('Sem conexão'); e.rede = true; throw e; };
  await assert.rejects(descobrirFeed('blog.com', buscar), /Sem conexão/);
  assert.equal(n, 1);
});

test('descobrirFeed recusa endereço inválido sem buscar', async () => {
  await assert.rejects(descobrirFeed('', async () => { throw new Error('não devia chamar'); }), /não parece válido/);
});
