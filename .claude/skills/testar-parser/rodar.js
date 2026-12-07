#!/usr/bin/env node
/* Skill /testar-parser.
   Sem argumentos: roda os casos de casos.js (e `node --test testes/`, se existir).
   Com arquivos:   node rodar.js --questoes q.txt [--gabarito g.txt]
                   mostra um resumo compacto do que o parser leu.
   Saída 1 se algum caso falhar. */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const raiz = path.resolve(__dirname, '..', '..', '..');
const P = require(path.join(raiz, 'parser.js'));

function resumo(q) {
  return {
    numero: q.numero, modulo: q.modulo, tipo: q.tipo, textoBase: q.textoBase,
    enunciado: q.enunciado, alternativas: q.alternativas,
    resposta: q.gabarito ? q.gabarito.resposta : null,
    comentario: q.gabarito ? q.gabarito.comentario : null
  };
}

// Comparação parcial: só confere as chaves presentes em "esperado".
function comparar(obtido, esperado, caminho, erros) {
  if (esperado !== null && typeof esperado === 'object' && !Array.isArray(esperado)) {
    for (const k of Object.keys(esperado)) {
      comparar(obtido == null ? undefined : obtido[k], esperado[k], `${caminho}.${k}`, erros);
    }
  } else if (Array.isArray(esperado) && esperado.length && typeof esperado[0] === 'object') {
    esperado.forEach((e, i) => comparar(obtido && obtido[i], e, `${caminho}[${i}]`, erros));
  } else if (JSON.stringify(obtido) !== JSON.stringify(esperado)) {
    erros.push(`${caminho}: esperado ${JSON.stringify(esperado)}, obtido ${JSON.stringify(obtido)}`);
  }
}

const args = process.argv.slice(2);
const arg = (nome) => { const i = args.indexOf(nome); return i >= 0 ? args[i + 1] : null; };

if (arg('--questoes')) {
  const q = fs.readFileSync(arg('--questoes'), 'utf8');
  const g = arg('--gabarito') ? fs.readFileSync(arg('--gabarito'), 'utf8') : '';
  const r = P.montarSimulado(q, g);
  console.log(JSON.stringify({ total: r.questoes.length, totalGabarito: r.totalGabarito, avisos: r.avisos }));
  r.questoes.forEach(x => console.log(JSON.stringify(resumo(x))));
  process.exit(0);
}

const casos = require('./casos.js');
let falhas = 0;
for (const c of casos) {
  const r = P.montarSimulado(c.questoes, c.gabarito || '');
  const obtido = { total: r.questoes.length, avisos: r.avisos, questoes: r.questoes.map(resumo) };
  const erros = [];
  comparar(obtido, c.esperado, 'resultado', erros);
  if (erros.length) {
    falhas++;
    console.log(`✗ ${c.nome}\n    ${erros.join('\n    ')}`);
  } else {
    console.log(`✓ ${c.nome}`);
  }
}
console.log(`\n${casos.length - falhas}/${casos.length} casos ok`);

if (fs.existsSync(path.join(raiz, 'testes'))) {
  console.log('\n--- node --test testes/');
  const t = spawnSync(process.execPath, ['--test', 'testes/'], { cwd: raiz, encoding: 'utf8' });
  const saida = (t.stdout + t.stderr).trim().split('\n');
  console.log(t.status === 0 ? saida.slice(-8).join('\n') : saida.slice(-60).join('\n'));
  if (t.status !== 0) falhas++;
}
process.exit(falhas ? 1 : 0);
