---
name: testar-parser
description: Roda os casos de teste do parser.js (alternativas, Certo/Errado, módulos, texto-base, gabarito, blocos de código, negrito) e mostra o que passou ou falhou. Também mostra como o parser lê um texto colado. Use depois de alterar o parser.js ou quando uma questão for importada errado.
argument-hint: "[texto ou descrição do caso a testar]"
allowed-tools: Bash(node .claude/skills/testar-parser/rodar.js:*), Read, Write, Edit
---

# Testar o parser

Argumentos recebidos: `$ARGUMENTS`

## Sem argumentos: rodar todos os casos

```bash
node .claude/skills/testar-parser/rodar.js
```

Responda em poucas linhas: quantos casos passaram e, para cada falha, o nome do caso e a diferença (esperado × obtido). Se a pasta `testes/` existir, o script também roda `node --test testes/`.

Se algo falhar, **não mude o `parser.js` nem o caso** por conta própria: diga se parece regressão do parser ou um caso desatualizado e pergunte como seguir.

## Com um texto: ver como o parser lê

1. Salve o texto das questões em `$TMPDIR/questoes.txt` (ou no diretório temporário da sessão) e, se houver, o gabarito em `gabarito.txt`. Não crie esses arquivos dentro do projeto.
2. Rode:
   ```bash
   node .claude/skills/testar-parser/rodar.js --questoes <arquivo> --gabarito <arquivo>
   ```
3. Mostre de forma curta o que foi lido (número, tipo, alternativas, resposta) e aponte o que parece errado.

## Acrescentar um caso

Quando o usuário pedir, ou quando um bug do parser for corrigido, acrescente um caso ao **fim** de `.claude/skills/testar-parser/casos.js`, seguindo o formato dos existentes:
- `nome` diz o que o caso protege (cite a versão se for um bug corrigido, ex.: "(v2.7.0)");
- textos curtos e, de preferência, reais;
- em `esperado`, só os campos que importam para o caso.

Rode o script de novo para confirmar que o caso passa.
