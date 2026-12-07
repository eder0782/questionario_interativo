# Roadmap — Simulado Interativo

Lista de melhorias possíveis, organizada em fases. Cada item é dividido em partes, e cada parte indica **quem deve executá-la** para gastar o mínimo de tokens.

Marque `[x]` quando terminar uma parte. Quando **todas** as partes de um item estiverem prontas, remova o item daqui e acrescente uma linha no topo de `ROADMAP-CONCLUIDO.md`.

---

## Legenda dos executores

| Símbolo | Quem | Quando usar |
|---|---|---|
| 👤 | **Você, sem IA** | Cliques em consoles (Firebase, Google Cloud), testes manuais no navegador/celular. **0 tokens.** |
| 🟢 **Haiku** | `claude-haiku-5-5` | Tarefas mecânicas e bem especificadas: poucos arquivos, padrão já existente, "faça igual a X". O mais barato. |
| 🟡 **Sonnet** | `claude-sonnet-5-5` | Implementar uma funcionalidade a partir de um plano ou de uma descrição clara. Bom equilíbrio entre custo e qualidade. |
| 🔴 **Opus** | `claude-opus-5-5` | Só para **planejar**: arquitetura, modelo de dados, regex difíceis do parser, decisões que afetam vários arquivos. Pedir uma resposta **curta** (o plano), não o código. |

Para trocar de modelo no Claude Code: `/model`.

## Regras para economizar tokens

1. **Uma parte por sessão.** Terminou uma parte → `/clear` (ou sessão nova) antes da próxima. Conversas longas são reenviadas a cada mensagem e custam cada vez mais.
2. **Planeje caro, execute barato.** Quando houver uma parte 🔴 Opus, peça que ela salve o plano em `docs/planos/<item>.md`. A parte seguinte (Sonnet/Haiku) começa com: *"Leia `docs/planos/<item>.md` e execute o passo 1."*. O plano só é pago uma vez.
3. **Aponte o lugar exato.** Diga arquivo e função (ex.: *"em `storage.js`, no `FirestoreAdapter.setDoc`"*). Evite pedidos como *"explore o projeto"*: o `CLAUDE.md` já dá o mapa.
4. **Teste você mesmo** no navegador em vez de pedir capturas de tela ou testes automáticos de interface ao modelo.
5. **Esforço baixo para tarefas simples.** Em partes 🟢 Haiku, não peça revisões, alternativas ou explicações longas.
6. **Não repita contexto.** Se algo deu errado, descreva só o erro (mensagem do console, linha), não a história toda.
7. **Versão do app:** a entrada em `versao.js` faz parte da **última** parte de cada item (mesma sessão, custo quase zero). Não abra uma sessão só para isso.

---

## Fase 1 — Segurança e custos  *(fazer primeiro)*

### 1.1 Restringir o banco ao seu usuário ("ETAPA 2" das regras)
Hoje qualquer conta Google pode gravar no seu Firestore.
- [ ] **A. 👤** Entrar no app, clicar em **UID** e copiar. No console do Firebase → Firestore → Regras: apagar o bloco da ETAPA 1, descomentar a ETAPA 2 com o seu UID e **Publicar**.
- [ ] **B. 🟢 Haiku** *(opcional, ou faça à mão)* — Atualizar `firestore.rules` no repositório igual ao que foi publicado.

### 1.2 Ativar o App Check
O código já está pronto (`script.js`, Módulo 12): só falta a chave.
- [ ] **A. 👤** Google Cloud → reCAPTCHA Enterprise → criar chave do site para o domínio do app. Firebase → App Check → registrar o app com essa chave.
- [ ] **B. 👤** Colar a chave em `appCheckSiteKey` no `firebase-config.js` *(é uma linha; nem precisa de IA)*.
- [ ] **C. 👤** Depois de alguns dias, conferir as métricas no App Check e ativar o **enforcement** do Firestore.

### 1.3 Limitar o tamanho dos documentos gravados
O Firestore recusa documentos acima de 1 MB.
- [ ] **A. 🟡 Sonnet** — Em `storage.js`, medir o tamanho do JSON antes de gravar no `FirestoreAdapter.setDoc` e lançar um erro claro. Em `script.js`, mostrar um aviso amigável (toast) quando isso ocorrer.

---

## Fase 2 — Qualidade e prevenção de bugs

### 2.1 Testes automáticos do parser
- [ ] **A. 👤** Criar a pasta `testes/exemplos/` com 5–10 textos reais de questões e gabaritos que você usa (incluindo os que já deram problema). *Isso evita que o modelo invente exemplos e economiza tokens.*
- [ ] **B. 🟡 Sonnet** — Montar `testes/parser.test.js` usando `node:test` (nativo do Node, sem `package.json`) com casos a partir desses exemplos e dos bugs das versões 2.6.3 (`COUNT(*)`) e 2.7.0 (`print(a)` em código). Comando: `node --test testes/`.
- [ ] **C. 🟢 Haiku** — Acrescentar mais casos seguindo o padrão já criado (repetitivo). Atualizar o `CLAUDE.md` com o comando de teste.

### 2.2 Rodar os testes automaticamente (GitHub Actions)
*Depende de 2.1.*
- [ ] **A. 🟢 Haiku** — Criar `.github/workflows/testes.yml` que roda `node --test testes/` em cada push e pull request.

### 2.3 Dividir o `script.js` em arquivos
*Fazer **antes** de 2.5 e das funcionalidades grandes da Fase 4.*
- [ ] **A. 🔴 Opus** — Só o **plano**, salvo em `docs/planos/2.3-dividir-script.md`: quais arquivos, o que cada Módulo usa do estado compartilhado (`app`, `els`, utilidades) e em que ordem carregar. Sem escrever código.
- [ ] **B. 🟡 Sonnet** — Executar o plano **um arquivo por sessão** (`/clear` entre eles).
- [ ] **C. 🟢 Haiku** — Atualizar os `<script>` do `index.html`, o `CLAUDE.md` e a entrada em `versao.js`.
- [ ] **D. 👤** Testar o fluxo completo: importar, fazer simulado, ver resultado, histórico, login.

### 2.4 Trocar `alert`/`confirm`/`prompt` por janelas do app
São 15 chamadas no `script.js`.
- [ ] **A. 🟡 Sonnet** — Criar funções `confirmar(msg)` e `avisar(msg)` que retornam `Promise`, reaproveitando `abrirModal`/`fecharModais` (Módulo 11) e o estilo `.modal-overlay`. Trocar **uma** chamada como exemplo.
- [ ] **B. 🟢 Haiku** — Trocar as demais seguindo o exemplo (ajustar as funções para `async`/`await` onde for preciso).

### 2.5 Atualizar o Firebase do modo "compat" para o modular
*Depende de 2.3. Não é urgente.*
- [ ] **A. 🔴 Opus** — Plano em `docs/planos/2.5-firebase-modular.md`: troca para ES modules via CDN, impacto no `FirestoreAdapter` (`storage.js`) e no Módulo 12 (login, `enablePersistence` → `persistentLocalCache`, App Check).
- [ ] **B. 🟡 Sonnet** — Executar o plano.
- [ ] **C. 👤** Testar login, sincronização, modo offline e o envio dos dados locais no 1º login.

---

## Fase 3 — Uso no celular e offline

### 3.1 Transformar em PWA (instalável e abrindo sem internet)
- [ ] **A. 🟢 Haiku** — Criar `manifest.json`, as tags `<link rel="manifest">`/`theme-color` no `index.html` e os ícones (192 e 512 px; pode ser um emoji 📝 sobre um fundo de cor).
- [ ] **B. 🟡 Sonnet** — Criar `sw.js` (service worker) que guarda os arquivos do app em cache, com o nome do cache ligado a `SIMULADO_VERSAO.atual` para atualizar sozinho a cada versão. Os scripts do Firebase via CDN também entram no cache.
- [ ] **C. 👤** Instalar no celular, ativar o modo avião e abrir o app.

### 3.2 Melhorias de uso no celular
- [ ] **A. 🟢 Haiku** — Só CSS em `style.css`: botões e alternativas com área de toque maior (≥ 44 px) em telas pequenas.
- [ ] **B. 🟡 Sonnet** — Gesto de deslizar para a questão anterior/próxima no Módulo 8 (Questionário), sem atrapalhar a rolagem do texto.
- [ ] **C. 👤** Testar no celular.

---

## Fase 4 — Funcionalidades de estudo

### 4.1 Caderno de erros dentro do app
- [ ] **A. 🔴 Opus** — Plano curto em `docs/planos/4.1-caderno-erros.md`: o caderno é gerado a partir de `resultados` (sem coleção nova) ou precisa de coleção própria? Onde fica na tela? Como refazer as questões?
- [ ] **B. 🟡 Sonnet** — Implementar (dados no `Repositorio` + tela).
- [ ] **C. 🟢 Haiku** — Se houver coleção nova: incluí-la em `COLECOES` e em `firestore.rules`. Entrada em `versao.js`.
- [ ] **D. 👤** Publicar as regras novas no console do Firebase e testar.

### 4.2 Revisão espaçada
*Depende de 4.1.*
- [ ] **A. 🔴 Opus** — Plano: intervalos (1, 3, 7, 15, 30 dias…), o que guardar por questão (próxima data, acertos seguidos) e como identificar a mesma questão entre simulados.
- [ ] **B. 🟡 Sonnet** — Implementar a lógica e a tela "Para revisar hoje".
- [ ] **C. 🟢 Haiku** — Regras do Firestore (se precisar) e `versao.js`.

### 4.3 Painel de desempenho por assunto (todos os simulados)
- [ ] **A. 🟡 Sonnet** — Calcular o acerto por módulo/assunto a partir do `historico` (sem ler todos os `resultados`, para economizar leituras no Firestore; se faltar dado no histórico, passar a gravá-lo ao finalizar o simulado). Gráfico simples em SVG, no mesmo estilo do gráfico de evolução.
- [ ] **B. 🟢 Haiku** — Ajustes de CSS e `versao.js`.

### 4.4 Banco de questões
*Grande. Depende de 2.3. Fazer depois de 4.1.*
- [ ] **A. 🔴 Opus** — Plano em `docs/planos/4.4-banco-questoes.md`: modelo de dados, como evitar questões duplicadas, filtros (assunto, origem, erradas), migração com a função `migrar()` do `storage.js`, limites do Firestore. Dividir em etapas.
- [ ] **B. 🟡 Sonnet** — Etapa 1: guardar as questões no banco ao importar.
- [ ] **C. 🟡 Sonnet** — Etapa 2: tela de listagem e filtros.
- [ ] **D. 🟡 Sonnet** — Etapa 3: montar um simulado a partir do banco.
- [ ] **E. 🟢 Haiku** — `COLECOES`, `firestore.rules`, `CLAUDE.md` e `versao.js`.
- [ ] **F. 👤** Publicar as regras e testar.

### 4.5 Anotações pessoais por questão
- [ ] **A. 🟡 Sonnet** — Campo de anotação na questão (Módulo 8) e no resultado (Módulo 9), gravado na sessão/resultado.

### 4.6 Exportar o resultado em PDF / imprimir
- [ ] **A. 🟢 Haiku** — Botão "Imprimir / PDF" no resultado chamando `window.print()`, mais um bloco `@media print` no `style.css` que esconde menus e botões. (O navegador já oferece "Salvar como PDF".)

### 4.7 Imagens nas questões
*Atenção ao limite de 1 MB do item 1.3.*
- [ ] **A. 🔴 Opus** — Plano: onde guardar as imagens (Firebase Storage × link externo × imagem embutida no texto), como marcá-las no texto colado e o custo de cada opção.
- [ ] **B. 👤** Se for usar o Firebase Storage: ativá-lo no console e publicar as regras.
- [ ] **C. 🟡 Sonnet** — Implementar.

---

## Fase 5 — Importação

### 5.1 Pré-visualização lado a lado
- [ ] **A. 🟡 Sonnet** — No Módulo 5 (Importação), mostrar as questões como o app entendeu ao lado do texto colado e destacar as que geraram aviso.

### 5.2 Importar direto de PDF
- [ ] **A. 🟡 Sonnet** — Usar o pdf.js (via CDN) para extrair o texto do PDF e colocá-lo na caixa de questões/gabarito.
- [ ] **B. 👤** Testar com 2–3 provas reais e salvar os textos extraídos em `testes/exemplos/`.
- [ ] **C. 🔴 Opus** — *Só se necessário:* ajustar o `parser.js` para problemas típicos de PDF (palavras hifenizadas, duas colunas, cabeçalho/rodapé repetidos).
- [ ] **D. 🟢 Haiku** — Adicionar casos de teste para esses exemplos (depende de 2.1).

### 5.3 Tabelas em Markdown nos enunciados
- [ ] **A. 🟡 Sonnet** — Reconhecer tabelas `| a | b |` e exibi-las como `<table>`, sem quebrar a leitura das alternativas no `parser.js`.
- [ ] **B. 🟢 Haiku** — Casos de teste (depende de 2.1) e `versao.js`.

---

## Fase 6 — Documentação

### 6.1 README completo
- [ ] **A. 🟢 Haiku** — Escrever o `README.md` a partir do `CLAUDE.md` e do `versao.js`: o que é o app, como usar (formatos aceitos), como rodar localmente e como configurar o Firebase (regras, domínios autorizados, App Check).

---

## Ordem sugerida

1. **Fase 1** inteira (quase toda 👤, custo ~0).
2. **2.1 → 2.2** (testes protegem tudo que vem depois).
3. **6.1** e **4.6** (baratas, só Haiku).
4. **2.3** (preparação para as funcionalidades grandes).
5. O que fizer mais falta no seu estudo: **4.1**, **3.1** ou **5.1**.
6. Depois: 2.4, 3.2, 4.3, 4.5, 5.3 → 4.2, 4.4, 4.7, 5.2, 2.5.
