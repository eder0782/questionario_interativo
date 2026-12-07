# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Visão geral

"Simulado Interativo": app web estático (HTML + CSS + JavaScript puro, sem framework, sem bundler, sem `package.json`). O usuário cola questões e gabarito comentado em texto livre, o app monta o simulado (modo Prova ou Estudo), corrige, guarda histórico/tentativas e, opcionalmente, sincroniza com o Firebase via login Google. Todo o código, comentários, nomes de variáveis e textos da interface estão em **português** — mantenha esse padrão.

## Como rodar

Não há build, lint nem suíte de testes. Para rodar, sirva a pasta por HTTP (o login Google não funciona via `file://`):

```bash
python3 -m http.server 8000
```

O `parser.js` é puro (sem DOM) e exporta via `module.exports`, então dá para testá-lo no Node:

```bash
node -e "const P=require('./parser.js'); const q=P.importarQuestoes('1. Pergunta\nA) x\nB) y'); console.log(JSON.stringify(q,null,2))"
```

(API exportada: `importarQuestoes`, `importarGabarito`, `montarSimulado`, `extrairAlternativas`, `rotulo`.) O `storage.js` também exporta para o Node.

## Arquitetura

Os scripts são carregados em ordem por `<script>` no fim de `index.html`, cada um uma IIFE que publica um global em `window`:

1. SDK Firebase **compat** 10.12.2 (CDN) → `firebase`
2. `versao.js` → `window.SIMULADO_VERSAO` (versão atual + histórico exibido na janela "Sobre")
3. `firebase-config.js` → `window.SIMULADO_FIREBASE` (config pública do projeto; não é segredo)
4. `parser.js` → `window.SimuladoParser` — funções puras que transformam o texto colado em questões/gabarito. Concentra a parte delicada: regex para numeração de questões, alternativas `(A)`/`A)`/`a)`, itens Certo/Errado (estilo Cebraspe), cabeçalhos `MÓDULO`, texto-base por intervalo ("questões de 1 a 8"), questões anuladas, marcações `**negrito**`/`*itálico*` e blocos de código entre ```` ``` ````. Mudanças em regex costumam ter efeitos colaterais (ex.: `COUNT(*)` confundido com itálico, `print(a)` confundido com alternativa) — teste com casos variados. Depois de alterar o parser, use o subagente `revisor-parser` (`.claude/agents/revisor-parser.md`) para revisar a mudança. Os casos de teste do parser ficam em `.claude/skills/testar-parser/casos.js` e rodam com `node .claude/skills/testar-parser/rodar.js` (skill `/testar-parser`); ao corrigir um bug do parser, acrescente um caso lá.
5. `storage.js` → `window.SimuladoStorage` — persistência em duas camadas:
   - **Adaptadores** com a mesma interface assíncrona estilo Firestore (`getDoc`, `setDoc`, `deleteDoc`, `listDocs`, `deleteCollection`): `LocalStorageAdapter` (com fallback em memória) e `FirestoreAdapter` (grava em `usuarios/{uid}/{colecao}/{id}`).
   - **`Repositorio`**: regras do app (sessões, histórico, resultados, preferências, backup). O resto do app só fala com o `Repositorio`, nunca direto com o banco. A troca de adaptador acontece em `Repositorio.usar(...)` no login/logout (fim do `script.js`).
6. `script.js` → toda a interface/DOM, organizada em blocos comentados "MÓDULO 1…12" (utilidades, estado, persistência, tema, importação, configuração, questionário, resultado, histórico/backup, evolução de tentativas, modais/teclado, conta Firebase e inicialização).

Coleções de dados (`COLECOES` em `storage.js`): `preferencias`, `sessoes`, `historico`, `resultados` (o resultado completo usa o mesmo id do item de histórico). **Se criar uma coleção nova, inclua-a também na lista permitida em `firestore.rules`**, senão o Firestore bloqueia a gravação. As regras são publicadas manualmente no console do Firebase.

Ao renderizar texto vindo do usuário, use o helper `esc()` do `script.js` (escape de HTML) antes de aplicar destaques.

## Versionamento

A cada mudança visível ao usuário, atualize `versao.js`: incremente `atual` (MAIOR.MENOR.CORREÇÃO) e acrescente a nova entrada **no início** de `historico`, com `versao`, `data`, `titulo` e `itens` escritos para o usuário final.

Atalho: a skill `/nova-versao [maior|menor|correcao] [título]` faz isso a partir do diff. Para fechar uma parte do roadmap antes do commit, use `/fechar-item [item parte]`: ela confere o diff em relação à `main` e roda só o que se aplica (testes e revisão do parser, coleções × `firestore.rules`, `esc()`, versão, roadmap). Hooks em `.claude/settings.json`: `node --check` após editar `.js` (e os casos do `/testar-parser` ao editar o `parser.js`) e um lembrete ao encerrar se arquivos visíveis mudaram sem atualizar o `versao.js`.

## Fluxo Git

Trabalhe **sempre na branch `dev`**: faça os commits e o push nela (não crie branches `claude/...`). A integração à `main` é feita por pull request `dev` → `main`, só quando o usuário pedir.

## Roadmap

Melhorias planejadas e o modelo indicado para cada parte estão em `ROADMAP.md`. Ao concluir uma parte, marque-a com `[x]`. Quando todas as partes de um item estiverem prontas, remova o item do `ROADMAP.md` e acrescente uma linha no topo de `ROADMAP-CONCLUIDO.md` (formato indicado no arquivo). Não é preciso ler o `ROADMAP-CONCLUIDO.md`; leia só o item do `ROADMAP.md` pedido na tarefa. Para ver o que falta (sem iniciar nada), use a skill `/proximos-passos [item]`.
