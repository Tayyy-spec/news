import { urlSegura } from './texto.js';

const texto = (v) => (typeof v === 'string' ? v : '');

// Confere itens vindos dos arquivos publicados pela rotina: descarta os que não têm
// título ou link http(s) e só passa adiante os campos esperados.
export function limparItens(lista) {
  if (!Array.isArray(lista)) return [];
  const saida = [];
  for (const i of lista) {
    const link = urlSegura(i && i.link);
    if (!link || !texto(i.titulo)) continue;
    saida.push({
      titulo: i.titulo,
      link,
      data: texto(i.data),
      fonte: texto(i.fonte),
      trecho: texto(i.trecho),
      imagem: urlSegura(i.imagem),
    });
  }
  return saida;
}
