---
name: proximos-passos
description: Lista os itens e partes pendentes do ROADMAP.md, com o executor indicado (você, Haiku, Sonnet, Opus), dependências e o próximo passo sugerido. Só lista; não inicia nenhuma implementação.
argument-hint: "[número do item, ex.: 2.1]"
allowed-tools: Bash(node .claude/skills/proximos-passos/listar.js:*)
---

# Próximos passos do roadmap

Argumento: `$ARGUMENTS`

**Esta skill só lista. Não edite arquivos, não leia código e não comece nenhuma parte**, mesmo que pareça simples. Quem decide o que fazer é o usuário.

1. Rode o script (com o número do item, se houver argumento):
   ```bash
   node .claude/skills/proximos-passos/listar.js $ARGUMENTS
   ```
2. Mostre o resultado ao usuário de forma organizada e curta, sem inventar itens nem reescrever o roadmap:
   - **Sem argumento**: os itens pendentes agrupados por fase, cada um com o progresso e a próxima parte (executor + resumo); os bloqueados com a dependência; e, no fim, o próximo sugerido.
   - **Com argumento**: todas as partes do item, marcando as feitas.
3. Se a próxima parte sugerida for de um modelo (🟢 Haiku, 🟡 Sonnet, 🔴 Opus), lembre em uma linha de abrir uma **sessão nova** com esse modelo (`/model`) para fazê-la. Se for 👤, diga que é com o usuário.
4. Termine perguntando qual parte o usuário quer fazer. **Não comece nada** sem a resposta.
