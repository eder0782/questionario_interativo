#!/usr/bin/env node
/* Skill /proximos-passos: lê o ROADMAP.md e lista o que falta, sem alterar nada.
   Uso: node listar.js            → todos os itens pendentes + próximo sugerido
        node listar.js 2.1        → detalhes de um item (todas as partes) */
const fs = require('fs');
const path = require('path');

const raiz = path.resolve(__dirname, '..', '..', '..');
const texto = fs.readFileSync(path.join(raiz, 'ROADMAP.md'), 'utf8');

// ---------- Leitura do roadmap ----------
const fases = [];
const itens = {};
let fase = null, item = null, ordem = '';
let naOrdem = false;
for (const linha of texto.split('\n')) {
  let m;
  if ((m = linha.match(/^## (Fase \d+.*)$/))) {
    fase = { titulo: m[1].replace(/\s*\*.*\*\s*$/, '').trim(), num: m[1].match(/Fase (\d+)/)[1], itens: [] };
    fases.push(fase); item = null; naOrdem = false; continue;
  }
  if (/^## Ordem sugerida/.test(linha)) { naOrdem = true; fase = null; item = null; continue; }
  if (/^## /.test(linha)) { naOrdem = false; fase = null; item = null; continue; }
  if (naOrdem) { ordem += linha + '\n'; continue; }
  if (fase && (m = linha.match(/^### (\d+\.\d+) (.*)$/))) {
    item = { num: m[1], titulo: m[2].trim(), fase, depende: [], partes: [], notas: [] };
    itens[item.num] = item; fase.itens.push(item); continue;
  }
  if (!item) continue;
  if ((m = linha.match(/^- \[( |x)\] \*\*([A-Z])\.\s*([^*]*)\*\*\s*(?:—\s*)?(.*)$/i))) {
    const exec = m[3].trim();
    item.partes.push({
      letra: m[2], feita: m[1].toLowerCase() === 'x',
      exec: /👤/.test(exec) ? '👤 Você' : exec,
      texto: m[4].trim()
    });
  } else if (/depende de/i.test(linha)) {
    item.depende = [...linha.matchAll(/(\d+\.\d+)/g)].map(x => x[1]);
    item.notas.push(linha.trim().replace(/^\*|\*$/g, ''));
  } else if (/^\*.*\*$/.test(linha.trim())) {
    item.notas.push(linha.trim().replace(/^\*|\*$/g, ''));
  }
}

const pendentes = (i) => i.partes.filter(p => !p.feita);
// Item que não está mais no ROADMAP.md foi concluído (movido para o ROADMAP-CONCLUIDO.md)
const concluido = (n) => !itens[n] || pendentes(itens[n]).length === 0;
const bloqueadoPor = (i) => i.depende.filter(d => !concluido(d));
const resumirParte = (p) => `${p.letra}. ${p.exec}${p.texto ? ' — ' + p.texto.replace(/\s+/g, ' ').slice(0, 110) + (p.texto.length > 110 ? '…' : '') : ''}`;

// ---------- Detalhe de um item ----------
const arg = process.argv[2];
if (arg) {
  const i = itens[arg];
  if (!i) { console.log(`Item ${arg} não está no ROADMAP.md (já concluído ou inexistente).`); process.exit(0); }
  console.log(`${i.num} ${i.titulo}  (${i.fase.titulo})`);
  i.notas.forEach(n => console.log(`  ${n}`));
  const b = bloqueadoPor(i);
  if (b.length) console.log(`  ⛔ Bloqueado: depende de ${b.join(', ')}`);
  i.partes.forEach(p => console.log(`  [${p.feita ? 'x' : ' '}] ${p.letra}. ${p.exec}${p.texto ? ' — ' + p.texto : ''}`));
  process.exit(0);
}

// ---------- Lista geral ----------
let total = 0, feitas = 0;
Object.values(itens).forEach(i => { total += i.partes.length; feitas += i.partes.length - pendentes(i).length; });
console.log(`Roadmap: ${feitas}/${total} partes feitas, ${Object.values(itens).length} itens em aberto.\n`);

for (const f of fases) {
  const abertos = f.itens.filter(i => pendentes(i).length);
  if (!abertos.length) continue;
  console.log(`== ${f.titulo}`);
  for (const i of abertos) {
    const pend = pendentes(i);
    const b = bloqueadoPor(i);
    const status = b.length ? `⛔ depende de ${b.join(', ')}` : `${i.partes.length - pend.length}/${i.partes.length}`;
    console.log(`${i.num} ${i.titulo}  [${status}]`);
    console.log(`     próxima: ${resumirParte(pend[0])}`);
  }
  console.log('');
}

// ---------- Próximo sugerido, pela "Ordem sugerida" ----------
const sequencia = [];
for (const linha of ordem.split('\n')) {
  for (const m of linha.matchAll(/Fase (\d+)|(\d+\.\d+)/g)) {
    if (m[1]) fases.filter(f => f.num === m[1]).forEach(f => f.itens.forEach(i => sequencia.push(i.num)));
    else sequencia.push(m[2]);
  }
}
const vistos = new Set();
const candidatos = sequencia.filter(n => !vistos.has(n) && vistos.add(n))
  .filter(n => itens[n] && pendentes(itens[n]).length && !bloqueadoPor(itens[n]).length);
if (candidatos.length) {
  const [a, ...resto] = candidatos;
  console.log(`➡ Próximo pela ordem sugerida: ${a} ${itens[a].titulo} — ${resumirParte(pendentes(itens[a])[0])}`);
  if (resto.length) console.log(`  Depois: ${resto.slice(0, 4).map(n => `${n} ${itens[n].titulo}`).join(' · ')}`);
} else {
  console.log('Nenhum item desbloqueado na ordem sugerida.');
}
