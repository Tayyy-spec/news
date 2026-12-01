// Gera os ícones PNG sem dependências: fundo escuro com três linhas de "manchete".
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const FUNDO = [0x0d, 0x11, 0x17];
const AZUL = [0x58, 0xa6, 0xff];
const CLARO = [0xe6, 0xed, 0xf3];

// Barras em frações do lado: [x0, x1, y0, y1, cor]
const BARRAS = [
  [0.22, 0.78, 0.25, 0.37, AZUL],
  [0.22, 0.78, 0.47, 0.54, CLARO],
  [0.22, 0.62, 0.64, 0.71, CLARO],
];

const TABELA = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = TABELA[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function bloco(tipo, dados) {
  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);
  const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tamanho, corpo, crc]);
}

function png(lado) {
  const linha = 1 + lado * 3;
  const pixels = Buffer.alloc(lado * linha);
  for (let y = 0; y < lado; y++) {
    pixels[y * linha] = 0; // filtro "nenhum"
    for (let x = 0; x < lado; x++) {
      const fx = x / lado;
      const fy = y / lado;
      const barra = BARRAS.find(([x0, x1, y0, y1]) => fx >= x0 && fx < x1 && fy >= y0 && fy < y1);
      const cor = barra ? barra[4] : FUNDO;
      pixels.set(cor, y * linha + 1 + x * 3);
    }
  }
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(lado, 0);
  cabecalho.writeUInt32BE(lado, 4);
  cabecalho[8] = 8; // bits por canal
  cabecalho[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', cabecalho),
    bloco('IDAT', deflateSync(pixels)),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(new URL('../icons/', import.meta.url), { recursive: true });
for (const lado of [180, 192, 512]) {
  writeFileSync(new URL('../icons/icon-' + lado + '.png', import.meta.url), png(lado));
  console.log('icons/icon-' + lado + '.png');
}
