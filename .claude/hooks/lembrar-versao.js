#!/usr/bin/env node
/* Hook Stop: se arquivos visíveis ao usuário mudaram (em relação à main,
   ou ao último commit quando a main não está disponível) e o versao.js não
   mudou, pede ao Claude que atualize a versão antes de encerrar.
   Só avisa uma vez por resposta (stop_hook_active evita repetição). */
const { execSync } = require('child_process');

const VISIVEIS = ['script.js', 'parser.js', 'index.html', 'style.css', 'storage.js'];

function git(cmd, cwd) {
  try { return execSync(`git ${cmd}`, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
}

let entrada = '';
process.stdin.on('data', (c) => (entrada += c));
process.stdin.on('end', () => {
  let dados = {};
  try { dados = JSON.parse(entrada); } catch {}
  if (dados.stop_hook_active) process.exit(0);

  const raiz = process.env.CLAUDE_PROJECT_DIR || dados.cwd || process.cwd();

  // Base de comparação: ponto em que a branch saiu da main; senão, o HEAD.
  let base = null;
  for (const ref of ['origin/main', 'main']) {
    base = git(`merge-base HEAD ${ref}`, raiz);
    if (base) break;
  }
  if (!base) base = 'HEAD';

  const saida = git(`diff --name-only ${base}`, raiz);
  if (saida === null) process.exit(0);
  const alterados = saida.split('\n').filter(Boolean);

  const visiveis = alterados.filter((f) => VISIVEIS.includes(f));
  if (visiveis.length === 0 || alterados.includes('versao.js')) process.exit(0);

  process.stdout.write(JSON.stringify({
    decision: 'block',
    reason:
      `Arquivos alterados (${visiveis.join(', ')}) sem atualização do versao.js. ` +
      'Se a mudança é visível ao usuário, incremente "atual" e acrescente a entrada no INÍCIO de "historico" ' +
      '(versao, data, titulo, itens para o usuário final), conforme o CLAUDE.md. ' +
      'Se não é visível (refatoração, comentário), pode encerrar normalmente.'
  }));
  process.exit(0);
});
