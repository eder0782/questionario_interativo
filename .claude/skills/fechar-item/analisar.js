#!/usr/bin/env node
/* Skill /fechar-item: analisa o que mudou na branch (em relação à main) e
   faz as checagens baratas sem gastar tokens. Imprime um relatório curto e,
   no fim, a lista de AÇÕES que o Claude ainda precisa executar. */
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const raiz = path.resolve(__dirname, '..', '..', '..');
const git = (cmd) => {
  try { return execSync(`git ${cmd}`, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
};
const ler = (f) => { try { return fs.readFileSync(path.join(raiz, f), 'utf8'); } catch { return ''; } };

// ---------- 1. O que mudou ----------
let base = null, refBase = 'HEAD (main indisponível: só mudanças não commitadas)';
for (const ref of ['origin/main', 'main']) {
  base = git(`merge-base HEAD ${ref}`);
  if (base) { refBase = ref; break; }
}
if (!base) base = 'HEAD';

const alterados = new Set((git(`diff --name-only ${base}`) || '').split('\n').filter(Boolean));
(git('ls-files --others --exclude-standard') || '').split('\n').filter(Boolean).forEach(f => alterados.add(f));
const novos = (git(`diff --name-only --diff-filter=A ${base}`) || '').split('\n').filter(Boolean)
  .concat((git('ls-files --others --exclude-standard') || '').split('\n').filter(Boolean));
const lista = [...alterados].sort();

console.log(`Base de comparação: ${refBase}`);
if (!lista.length) { console.log('Nada mudou. Nada a fechar.'); process.exit(0); }
console.log(`Arquivos alterados (${lista.length}): ${lista.join(', ')}`);

const acoes = [];
const avisos = [];

// ---------- 2. Sintaxe dos .js ----------
const js = lista.filter(f => f.endsWith('.js') && fs.existsSync(path.join(raiz, f)));
const comErro = js.filter(f => spawnSync(process.execPath, ['--check', path.join(raiz, f)]).status !== 0);
console.log(`Sintaxe: ${js.length ? (comErro.length ? `ERRO em ${comErro.join(', ')}` : `ok (${js.length} arquivo(s) .js)`) : 'nenhum .js alterado'}`);
if (comErro.length) acoes.push(`CORRIGIR_SINTAXE: ${comErro.join(', ')} (rode node --check no arquivo para ver o erro)`);

// ---------- 3. Parser ----------
if (alterados.has('parser.js')) {
  const script = path.join(raiz, '.claude', 'skills', 'testar-parser', 'rodar.js');
  if (fs.existsSync(script)) {
    const r = spawnSync(process.execPath, [script], { cwd: raiz, encoding: 'utf8' });
    const resumo = (r.stdout.match(/\d+\/\d+ casos ok/) || ['?'])[0];
    console.log(`Casos do parser: ${r.status === 0 ? 'ok' : 'FALHOU'} (${resumo})`);
    if (r.status !== 0) {
      acoes.push('TESTES_PARSER_FALHANDO:\n' + r.stdout.split('\n').filter(l => /^✗|^\s{4}/.test(l)).join('\n'));
    }
  }
  const casosAlterados = alterados.has('.claude/skills/testar-parser/casos.js');
  acoes.push('REVISAR_PARSER: chamar o subagente revisor-parser (pular se já foi chamado nesta conversa para o mesmo diff)');
  if (!casosAlterados) acoes.push('CASO_NOVO_PARSER: se a mudança corrige um bug ou cria um formato novo, acrescentar um caso em .claude/skills/testar-parser/casos.js');
}

// ---------- 4. Coleções × firestore.rules ----------
const colecoes = ((ler('storage.js').match(/COLECOES\s*=\s*{([\s\S]*?)}/) || [])[1] || '')
  .match(/:\s*'([^']+)'/g)?.map(s => s.match(/'([^']+)'/)[1]) || [];
const regras = ler('firestore.rules');
const listasRegras = [...regras.matchAll(/colecao in \[([^\]]*)\]/g)].map(m => m[1]);
const faltando = colecoes.filter(c => listasRegras.some(l => !l.includes(`'${c}'`)));
if (alterados.has('storage.js') || alterados.has('firestore.rules')) {
  console.log(`Coleções × firestore.rules: ${faltando.length ? `FALTA ${faltando.join(', ')}` : 'ok'}`);
}
if (faltando.length) {
  acoes.push(`REGRAS_FIRESTORE: incluir ${faltando.join(', ')} nas listas "colecao in [...]" do firestore.rules (as duas etapas)`);
  avisos.push('Depois do merge, publique o firestore.rules no console do Firebase (é manual).');
} else if (alterados.has('firestore.rules')) {
  avisos.push('O firestore.rules mudou: publique-o no console do Firebase depois do merge (é manual).');
}

// ---------- 5. HTML montado sem esc() ----------
if (alterados.has('script.js')) {
  const seguros = /^(esc|fmt|fmtTexto|paragrafosHtml|destacar)\(/;
  const linhas = (git(`diff -U0 ${base} -- script.js`) || '').split('\n')
    .filter(l => l.startsWith('+') && !l.startsWith('+++'))
    .map(l => l.slice(1))
    .filter(l => /<\w/.test(l) && /\$\{/.test(l))
    .filter(l => [...l.matchAll(/\$\{\s*([^}]*)\}/g)].some(m => !seguros.test(m[1].trim())));
  console.log(`HTML com \${...} sem esc(): ${linhas.length ? `${linhas.length} linha(s) para conferir` : 'nenhuma'}`);
  if (linhas.length) {
    acoes.push('CONFERIR_ESC: nestas linhas novas, confirmar que todo texto vindo do usuário passa por esc() (números, contadores e textos fixos estão ok):\n' +
      linhas.slice(0, 20).map(l => '  ' + l.trim()).join('\n'));
  }
}

// ---------- 6. Versão ----------
const VISIVEIS = ['script.js', 'parser.js', 'index.html', 'style.css', 'storage.js'];
const visiveis = lista.filter(f => VISIVEIS.includes(f));
if (visiveis.length && !alterados.has('versao.js')) {
  acoes.push(`NOVA_VERSAO: ${visiveis.join(', ')} mudaram e o versao.js não. Se for visível ao usuário, siga .claude/skills/nova-versao/SKILL.md`);
}
const versao = (ler('versao.js').match(/atual:\s*'([^']+)'/) || [])[1];
console.log(`Versão: ${alterados.has('versao.js') ? `atualizada (${versao})` : (visiveis.length ? 'NÃO atualizada' : 'não se aplica')}`);

// ---------- 7. Roadmap ----------
console.log(`ROADMAP.md: ${alterados.has('ROADMAP.md') ? 'alterado' : 'não alterado'}`);
acoes.push('ROADMAP: marcar [x] na(s) parte(s) concluída(s); se todas as partes do item estiverem prontas, remover o item e acrescentar a linha no topo do ROADMAP-CONCLUIDO.md');

// ---------- 8. CLAUDE.md ----------
const estruturais = novos.filter(f => /\.(js|html|css|rules|yml|json)$/.test(f) && !f.startsWith('testes/exemplos/'));
if (estruturais.length && !alterados.has('CLAUDE.md')) {
  acoes.push(`CLAUDE_MD: arquivos novos (${estruturais.join(', ')}). Se mudam a arquitetura ou criam um comando novo, acrescentar uma linha curta no CLAUDE.md`);
}

// ---------- Saída ----------
console.log('\nAÇÕES:');
acoes.forEach((a, i) => console.log(`${i + 1}. ${a}`));
if (avisos.length) { console.log('\nAVISOS PARA O USUÁRIO:'); avisos.forEach(a => console.log(`- ${a}`)); }
