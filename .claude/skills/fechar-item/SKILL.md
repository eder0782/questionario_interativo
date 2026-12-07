---
name: fechar-item
description: Fecha uma parte do ROADMAP antes do commit/PR. Analisa o diff em relação à main e roda só o que se aplica ao que mudou (sintaxe, testes e revisão do parser, coleções do Firestore, escape de HTML, versão, roadmap, CLAUDE.md).
disable-model-invocation: true
argument-hint: "[item e parte do roadmap, ex.: 2.1 B]"
allowed-tools: Bash(node .claude/skills/fechar-item/analisar.js), Bash(node .claude/skills/testar-parser/rodar.js:*), Bash(node --check:*), Bash(git diff:*), Bash(git status:*), Bash(git log:*), Bash(git merge-base:*), Bash(date:*), Read, Edit, Agent
---

# Fechar item do roadmap

Item/parte informado: `$ARGUMENTS`

## 1. Analisar (sem gastar tokens à toa)

```bash
node .claude/skills/fechar-item/analisar.js
```

O script já roda a sintaxe dos `.js`, os casos do parser e confere coleções × `firestore.rules`. Confie no relatório: **não repita essas checagens** e não leia arquivos inteiros.

## 2. Executar só as AÇÕES listadas, na ordem

Ações que **não** aparecem no relatório não se aplicam: pule. Se uma ação já foi feita nesta conversa para o mesmo diff (ex.: o revisor-parser já rodou), pule e diga isso.

- **CORRIGIR_SINTAXE / TESTES_PARSER_FALHANDO**: mostre o erro e pergunte antes de mudar o código. Não continue fechando o item com isso quebrado.
- **REVISAR_PARSER**: chame o subagente `revisor-parser`. Se ele apontar problema, mostre e pergunte antes de corrigir.
- **CASO_NOVO_PARSER**: se a mudança corrige um bug ou aceita um formato novo, acrescente um caso curto no fim de `.claude/skills/testar-parser/casos.js` e rode `node .claude/skills/testar-parser/rodar.js`.
- **REGRAS_FIRESTORE**: inclua as coleções nas listas `colecao in [...]` do `firestore.rules` (ETAPA 1 e ETAPA 2).
- **CONFERIR_ESC**: olhe só as linhas listadas. Se algum texto vindo do usuário entra no HTML sem `esc()`/`fmt()`, aponte e corrija.
- **NOVA_VERSAO**: se a mudança é visível ao usuário, leia `.claude/skills/nova-versao/SKILL.md` e siga os passos dela. Se não é visível, pule e diga por quê.
- **ROADMAP**: se a mudança não corresponde a nenhum item do roadmap, pule. Caso contrário, use o item/parte do argumento. Sem argumento, deduza pelo diff e confirme com o usuário antes de marcar. Marque `[x]`; se todas as partes do item ficaram prontas, remova o item do `ROADMAP.md` e acrescente no topo da lista do `ROADMAP-CONCLUIDO.md` uma linha no formato indicado lá (PR `#?` se ainda não houver).
- **CLAUDE_MD**: só se o arquivo novo mudar a arquitetura ou criar um comando. Uma linha curta.

## 3. Resumo final

Em poucas linhas: o que foi conferido, o que foi alterado, o que foi pulado e os **AVISOS PARA O USUÁRIO** do relatório. Por fim, pergunte se deve fazer o commit e abrir o pull request. **Não faça commit sem confirmação.**
