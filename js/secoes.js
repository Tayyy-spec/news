// Seções da aba Notícias e os feeds de jornais que alimentam cada uma.
// Todos foram conferidos em 2026-12-01: trazem resumo e, quase todos, imagem.
const G1 = 'https://g1.globo.com/rss/g1/';
const AGENCIA = 'https://agenciabrasil.ebc.com.br/rss/';
const FOLHA = 'https://feeds.folha.uol.com.br/';
const BBC = { fonte: 'BBC News Brasil', url: 'https://feeds.bbci.co.uk/portuguese/rss.xml' };

const g1 = (caminho = '') => ({ fonte: 'G1', url: G1 + caminho });
const agencia = (editoria) => ({ fonte: 'Agência Brasil', url: AGENCIA + editoria + '/feed.xml' });
const folha = (editoria) => ({ fonte: 'Folha', url: FOLHA + editoria + '/rss091.xml' });

export const SECOES = [
  { id: 'principais', nome: 'Principais', feeds: [g1(), BBC, { fonte: 'CNN Brasil', url: 'https://www.cnnbrasil.com.br/feed/' }, agencia('ultimasnoticias')] },
  { id: 'brasil', nome: 'Brasil', feeds: [g1('politica/'), agencia('geral'), { fonte: 'CartaCapital', url: 'https://www.cartacapital.com.br/feed/' }] },
  { id: 'mundo', nome: 'Mundo', feeds: [g1('mundo/'), BBC, agencia('internacional'), folha('mundo')] },
  { id: 'economia', nome: 'Economia', feeds: [g1('economia/'), agencia('economia'), { fonte: 'InfoMoney', url: 'https://www.infomoney.com.br/feed/' }, folha('mercado')] },
  { id: 'tecnologia', nome: 'Tecnologia', feeds: [g1('tecnologia/'), { fonte: 'Canaltech', url: 'https://canaltech.com.br/rss/' }, { fonte: 'Olhar Digital', url: 'https://olhardigital.com.br/feed/' }] },
  { id: 'ciencia', nome: 'Ciência', feeds: [g1('ciencia/'), { fonte: 'Jornal da USP', url: 'https://jornal.usp.br/editorias/ciencias/feed/' }, { fonte: 'Pesquisa Fapesp', url: 'https://revistapesquisa.fapesp.br/feed/' }] },
  { id: 'saude', nome: 'Saúde', feeds: [g1('saude/'), agencia('saude')] },
  { id: 'cultura', nome: 'Cultura', feeds: [g1('pop-arte/'), agencia('cultura'), folha('ilustrada')] },
  { id: 'esportes', nome: 'Esportes', feeds: [{ fonte: 'ge', url: 'https://ge.globo.com/rss/ge/' }, { fonte: 'Gazeta Esportiva', url: 'https://www.gazetaesportiva.com/feed/' }, agencia('esportes')] },
];
