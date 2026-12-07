#!/usr/bin/env node
/* Hook PostToolUse: depois de editar um .js, confere a sintaxe com
   `node --check`. Se o arquivo editado for o parser.js, roda também os
   casos da skill /testar-parser (que incluem `node --test testes/`, se existir).
   Saída 2 devolve o erro ao Claude para ele corrigir; saída 0 não faz nada. */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

let entrada = '';
process.stdin.on('data', (c) => (entrada += c));
process.stdin.on('end', () => {
  let dados;
  try { dados = JSON.parse(entrada); } catch { process.exit(0); }

  const arquivo = dados && dados.tool_input && dados.tool_input.file_path;
  if (!arquivo || !arquivo.endsWith('.js') || !fs.existsSync(arquivo)) process.exit(0);

  const checagem = spawnSync(process.execPath, ['--check', arquivo], { encoding: 'utf8' });
  if (checagem.status !== 0) {
    process.stderr.write(`Erro de sintaxe em ${arquivo}:\n${checagem.stderr}`);
    process.exit(2);
  }

  const raiz = process.env.CLAUDE_PROJECT_DIR || dados.cwd || process.cwd();
  if (path.basename(arquivo) === 'parser.js') {
    // Casos da skill /testar-parser (rodar.js também roda testes/, se existir)
    const script = path.join(raiz, '.claude', 'skills', 'testar-parser', 'rodar.js');
    const pastaTestes = path.join(raiz, 'testes');
    let r = null, nome = '';
    if (fs.existsSync(script)) {
      r = spawnSync(process.execPath, [script], { cwd: raiz, encoding: 'utf8' });
      nome = '/testar-parser';
    } else if (fs.existsSync(pastaTestes)) {
      r = spawnSync(process.execPath, ['--test', 'testes/'], { cwd: raiz, encoding: 'utf8' });
      nome = 'node --test testes/';
    }
    if (r && r.status !== 0) {
      const saida = (r.stdout + r.stderr).split('\n').filter(l => !l.startsWith('✓')).slice(-60).join('\n');
      process.stderr.write(`Os testes do parser falharam (${nome}):\n${saida}`);
      process.exit(2);
    }
  }
  process.exit(0);
});
