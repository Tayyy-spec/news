import test from 'node:test';
import assert from 'node:assert/strict';
import { lerFeed } from '../js/feed.js';
import { SECOES } from '../js/secoes.js';

const rss = (itens) => '<?xml version="1.0"?><rss version="2.0"><channel><title>X</title>' + itens + '</channel></rss>';

test('G1: usa a linha fina como resumo e a imagem do media:content', () => {
  const xml = rss(`<item><title>China testou arma &amp; mais</title>
    <atom:subtitle>Segundo fontes, Pequim testou uma arma espacial.</atom:subtitle>
    <link>https://g1.globo.com/mundo/noticia/x.ghtml</link>
    <description> <![CDATA[ <img src="https://s2.glbimg.com/na-descricao.jpg" /><br /> ]]> Texto longo da matéria que não deve virar resumo.</description>
    <media:content url="https://s2.glbimg.com/foto.jpg?a=1&amp;b=2" medium="image"/>
    <pubDate>Tue, 01 Dec 2026 17:21:24 -0000</pubDate></item>`);
  assert.deepEqual(lerFeed(xml, 'G1'), [{
    titulo: 'China testou arma & mais',
    link: 'https://g1.globo.com/mundo/noticia/x.ghtml',
    data: '2026-12-01T17:21:24.000Z',
    fonte: 'G1',
    trecho: 'Segundo fontes, Pequim testou uma arma espacial.',
    imagem: 'https://s2.glbimg.com/foto.jpg?a=1&b=2',
  }]);
});

test('sem linha fina: resumo vem da descrição e imagem da primeira <img>', () => {
  const xml = rss(`<item><title>Título</title><link>https://g1.globo.com/a</link>
    <description><![CDATA[<img src="https://s2.glbimg.com/na-descricao.jpg" /><br />]]> Começo do texto da matéria.</description></item>`);
  const [i] = lerFeed(xml, 'G1');
  assert.equal(i.trecho, 'Começo do texto da matéria.');
  assert.equal(i.imagem, 'https://s2.glbimg.com/na-descricao.jpg');
  assert.equal(i.data, '');
});

test('BBC: título em CDATA, descrição e media:thumbnail', () => {
  const xml = rss(`<item><title><![CDATA[O país que atrai 'brasileiros']]></title>
    <description><![CDATA[Brasileiros lideraram o ranking.]]></description>
    <link>https://www.bbc.com/portuguese/articles/abc?at_medium=RSS&amp;at_campaign=rss</link>
    <pubDate>Tue, 01 Dec 2026 09:42:50 GMT</pubDate>
    <media:thumbnail width="240" height="135" url="https://ichef.bbci.co.uk/foto.jpg"/></item>`);
  const [i] = lerFeed(xml, 'BBC News Brasil');
  assert.equal(i.titulo, "O país que atrai 'brasileiros'");
  assert.equal(i.link, 'https://www.bbc.com/portuguese/articles/abc?at_medium=RSS&at_campaign=rss');
  assert.equal(i.trecho, 'Brasileiros lideraram o ranking.');
  assert.equal(i.imagem, 'https://ichef.bbci.co.uk/foto.jpg');
});

test('Agência Brasil: imagem-destaque e descrição com HTML escapado, ignorando o logo', () => {
  const xml = rss(`<item><title>ONU: Brasil sobe no IDH </title><link>https://agenciabrasil.ebc.com.br/x</link>
    <imagem-destaque>https://imagens.ebc.com.br/foto.jpg</imagem-destaque>
    <description>&lt;p&gt;&lt;a href=&quot;https://agenciabrasil.ebc.com.br/x&quot;&gt;&lt;img src=&quot;https://cdn.x/logo-agenciabrasil.svg&quot; alt=&quot;Logo&quot;&gt;&lt;/a&gt;&lt;/p&gt;O Brasil subiu duas posições.</description>
    <pubDate>Tue, 01 Dec 2026 13:22:00 -0300</pubDate></item>`);
  const [i] = lerFeed(xml, 'Agência Brasil');
  assert.equal(i.titulo, 'ONU: Brasil sobe no IDH');
  assert.equal(i.trecho, 'O Brasil subiu duas posições.');
  assert.equal(i.imagem, 'https://imagens.ebc.com.br/foto.jpg');
  assert.equal(i.data, '2026-12-01T16:22:00.000Z');
});

test('anexo só vale como imagem se o tipo for imagem', () => {
  const com = rss('<item><title>A</title><link>https://a.com/1</link><enclosure url="https://a.com/f.jpg" length="1" type="image/jpeg"/></item>');
  const sem = rss('<item><title>A</title><link>https://a.com/1</link><enclosure url="https://a.com/f.mp3" length="1" type="audio/mpeg"/></item>');
  assert.equal(lerFeed(com)[0].imagem, 'https://a.com/f.jpg');
  assert.equal(lerFeed(sem)[0].imagem, '');
});

test('Folha: desembrulha o link, decodifica o título e não tem imagem', () => {
  const xml = rss(`<item><title>&apos;Slopaganda&apos; é a palavra do ano</title>
    <link>https://redir.folha.com.br/redir/online/mundo/rss091/*https://www1.folha.uol.com.br/mundo/2026/12/x.shtml</link>
    <description>O fenômeno tomou conta das &lt;a href=&quot;https://x&quot;&gt;redes sociais&lt;/a&gt; em 2026.</description>
    <pubDate>01 Dec 2026 13:17:00 -0300</pubDate></item>`);
  const [i] = lerFeed(xml, 'Folha');
  assert.equal(i.titulo, "'Slopaganda' é a palavra do ano");
  assert.equal(i.link, 'https://www1.folha.uol.com.br/mundo/2026/12/x.shtml');
  assert.equal(i.trecho, 'O fenômeno tomou conta das redes sociais em 2026.');
  assert.equal(i.imagem, '');
  assert.equal(i.data, '2026-12-01T16:17:00.000Z');
});

test('resumo longo é cortado e item sem link ou título é ignorado', () => {
  const xml = rss(`<item><title>Longo</title><link>https://a.com/1</link><description>${'palavra '.repeat(80)}</description></item>
    <item><title>Sem link</title></item><item><link>https://a.com/2</link></item>
    <item><title>Link ruim</title><link>javascript:alert(1)</link></item>`);
  const itens = lerFeed(xml);
  assert.equal(itens.length, 1);
  assert.ok(itens[0].trecho.length <= 221 && itens[0].trecho.endsWith('…'));
});

test('aceita RDF com dc:date e recusa o que não é feed', () => {
  const rdf = '<rdf:RDF><item rdf:about="x"><title>DW</title><link>https://www.dw.com/pt-br/a</link><description>Resumo.</description><dc:date>2026-12-01T16:18:00Z</dc:date></item></rdf:RDF>';
  assert.equal(lerFeed(rdf, 'DW')[0].data, '2026-12-01T16:18:00.000Z');
  assert.throws(() => lerFeed('<html><body>bloqueado</body></html>'), /não é um feed/);
  assert.throws(() => lerFeed(''), /não é um feed/);
});

test('Atom: entry, link por href, summary e published', () => {
  const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>The Conversation</title>
    <entry><id>tag:x,2026:1</id><published>2026-11-30T13:41:27Z</published><updated>2026-12-01T00:00:00Z</updated>
    <link rel="self" href="https://theconversation.com/feed"/>
    <link rel="alternate" type="text/html" href="https://theconversation.com/biomarcadores-1?a=1&amp;b=2"/>
    <title>Biomarcadores: como são usados</title>
    <summary type="html">&lt;figure&gt;&lt;img src="https://images.theconversation.com/f.jpg"/&gt;&lt;/figure&gt;&lt;p&gt;Biólogo explica.&lt;/p&gt;</summary></entry></feed>`;
  assert.deepEqual(lerFeed(atom, 'The Conversation Brasil'), [{
    titulo: 'Biomarcadores: como são usados',
    link: 'https://theconversation.com/biomarcadores-1?a=1&b=2',
    data: '2026-11-30T13:41:27.000Z',
    fonte: 'The Conversation Brasil',
    trecho: 'Biólogo explica.',
    imagem: 'https://images.theconversation.com/f.jpg',
  }]);
});

test('resumo de WordPress: tira o "[…]" e o "O post … apareceu primeiro em …"', () => {
  const xml = rss(`<item><title>Edição 320</title><link>https://rascunho.com.br/e</link>
    <description><![CDATA[<p>Um começo de texto que segue [&#8230;]</p>
<p>O post <a href="x">Edição 320</a> apareceu primeiro em <a href="y">Rascunho</a>.</p>]]></description></item>`);
  assert.equal(lerFeed(xml)[0].trecho, 'Um começo de texto que segue…');
});

test('SECOES: nove seções, cada uma com feeds https nomeados', () => {
  assert.deepEqual(SECOES.map((s) => s.id), ['principais', 'brasil', 'mundo', 'economia', 'tecnologia', 'ciencia', 'saude', 'cultura', 'esportes']);
  for (const s of SECOES) {
    assert.ok(s.nome && s.feeds.length >= 2, s.id);
    for (const f of s.feeds) assert.ok(f.fonte && f.url.startsWith('https://'), s.id + ' ' + f.url);
  }
});
