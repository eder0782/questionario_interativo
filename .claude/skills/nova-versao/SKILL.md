---
name: nova-versao
description: Atualiza o versao.js com uma nova entrada de versão a partir das mudanças feitas na branch.
disable-model-invocation: true
argument-hint: "[maior|menor|correcao] [título opcional]"
allowed-tools: Bash(git diff:*), Bash(git log:*), Bash(git merge-base:*), Bash(git status:*), Bash(date:*), Bash(node --check:*), Read, Edit
---

# Nova versão do Simulado Interativo

Argumentos recebidos: `$ARGUMENTS`

## Passos

1. **Descobrir o que mudou.** Rode `git status --short` e compare com a main:
   `git diff --stat $(git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main 2>/dev/null || echo HEAD)`.
   Leia só os trechos do diff necessários para entender as mudanças; não leia arquivos inteiros.
   Ignore mudanças que não são visíveis ao usuário (`.claude/`, `CLAUDE.md`, `ROADMAP.md`, testes, comentários, refatorações).

2. **Escolher o tipo de aumento** (MAIOR.MENOR.CORREÇÃO), a menos que o argumento já diga:
   - `maior`: mudança grande, de estrutura;
   - `menor`: funcionalidade nova;
   - `correcao`: ajuste ou correção pequena.

3. **Editar o `versao.js`:**
   - Atualizar `atual` com o novo número.
   - Acrescentar a nova entrada **no INÍCIO** de `historico`, no mesmo formato das existentes:
     `versao`, `data` (data de hoje, `date +%F`), `titulo` (curto; use o do argumento, se houver) e `itens`.
   - Os `itens` são escritos **para o usuário final**, em português: o que ele percebe de diferente, sem nomes de arquivos, funções ou termos técnicos internos. De 1 a 4 itens.
   - Use aspas simples, como no resto do arquivo.

4. **Conferir** com `node --check versao.js`.

5. **Responder em uma ou duas linhas**: versão anterior → nova e o título. Não faça commit.

Se não houver nenhuma mudança visível ao usuário, não edite nada: diga isso e pare.
