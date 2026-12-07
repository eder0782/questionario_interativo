/* Casos de teste do parser.js usados pela skill /testar-parser.
   Cada caso: nome, questoes (texto), gabarito (texto) e esperado.
   "esperado" é comparado de forma PARCIAL: só os campos escritos são conferidos.
     - total: número de questões finais
     - questoes: lista, na ordem, com os campos a conferir em cada questão
       (numero, modulo, tipo, enunciado, alternativas, resposta, comentario,
        textoBase {de, ate, texto})
     - avisos: campos de avisos do montarSimulado (ex.: { descartadas: 1 })
   Para acrescentar um caso: copie um existente, cole o texto real e rode
   `node .claude/skills/testar-parser/rodar.js` para conferir. */
module.exports = [
  {
    nome: 'Alternativas no formato (A)',
    questoes: '1. Pergunta?\n(A) um\n(B) dois\n(C) três',
    gabarito: '1. B',
    esperado: { total: 1, questoes: [{ numero: 1, tipo: 'multipla', enunciado: 'Pergunta?', alternativas: { A: 'um', B: 'dois', C: 'três' }, resposta: 'B' }] }
  },
  {
    nome: 'Alternativas minúsculas a) e numeração 1)',
    questoes: '1) Pergunta?\na) um\nb) dois',
    gabarito: '1 - A',
    esperado: { questoes: [{ numero: 1, alternativas: { A: 'um', B: 'dois' }, resposta: 'A' }] }
  },
  {
    nome: 'Prefixo "Questão N" na questão e no gabarito',
    questoes: 'Questão 2 - Qual?\nA) x\nB) y',
    gabarito: 'Questão 2: letra B',
    esperado: { questoes: [{ numero: 2, enunciado: 'Qual?', resposta: 'B' }] }
  },
  {
    nome: 'Itens Certo/Errado (Cebraspe) com "Julgue os itens"',
    questoes: 'Julgue os itens a seguir.\n1. O céu é azul.\n2. O sol é frio.',
    gabarito: '1 Certo\n2 Errado',
    esperado: { total: 2, questoes: [
      { numero: 1, tipo: 'ce', enunciado: 'O céu é azul.', resposta: 'C' },
      { numero: 2, tipo: 'ce', resposta: 'E' }
    ] }
  },
  {
    nome: 'Módulos com numeração repetida pareiam com o gabarito na ordem',
    questoes: 'MÓDULO 1 - Português\n1. P1?\nA) a\nB) b\nMÓDULO 2 - Matemática\n1. P2?\nA) c\nB) d',
    gabarito: 'MÓDULO 1\n1. A\nMÓDULO 2\n1. B',
    esperado: { total: 2, avisos: { numerosRepetidos: true }, questoes: [
      { numero: 1, modulo: 'MÓDULO 1 - Português', enunciado: 'P1?', resposta: 'A' },
      { numero: 1, modulo: 'MÓDULO 2 - Matemática', enunciado: 'P2?', resposta: 'B' }
    ] }
  },
  {
    nome: 'Texto-base "questões de 1 a 2" + gabarito compacto (v2.0.1)',
    questoes: 'Texto para as questões de 1 a 2\nEra uma vez um texto.\n1. Q1?\nA) a\nB) b\n2. Q2?\nA) c\nB) d',
    gabarito: '1-A 2-B',
    esperado: { total: 2, questoes: [
      { numero: 1, textoBase: { de: 1, ate: 2, texto: 'Era uma vez um texto.' }, enunciado: 'Q1?', resposta: 'A' },
      { numero: 2, textoBase: { de: 1, ate: 2 }, resposta: 'B' }
    ] }
  },
  {
    nome: 'Texto-base em inglês "questions 1 through 2" (v2.0.1)',
    questoes: 'Read the text to answer questions 1 through 2\nOnce upon a time.\n1. Q1?\nA) a\nB) b\n2. Q2?\nA) c\nB) d',
    gabarito: '1-A 2-B',
    esperado: { questoes: [{ textoBase: { de: 1, ate: 2, texto: 'Once upon a time.' } }, { textoBase: { de: 1, ate: 2 } }] }
  },
  {
    nome: 'Questão anulada',
    questoes: '1. P?\nA) a\nB) b',
    gabarito: '1. Anulada',
    esperado: { questoes: [{ resposta: 'X' }], avisos: { letraInvalida: [] } }
  },
  {
    nome: 'print(a) dentro de bloco de código não vira alternativa (v2.7.0)',
    questoes: '1. Qual a saída?\n```\na = 2\nprint(a)\n```\nA) 2\nB) erro',
    gabarito: '1. A',
    esperado: { questoes: [{ enunciado: 'Qual a saída?\n```\na = 2\nprint(a)\n```', alternativas: { A: '2', B: 'erro' }, resposta: 'A' }] }
  },
  {
    nome: 'COUNT(*) duas vezes na mesma linha fica intacto (v2.6.3)',
    questoes: '1. O que faz SELECT COUNT(*) FROM t e COUNT(*) FROM u?\nA) conta\nB) soma',
    gabarito: '1. A',
    esperado: { questoes: [{ enunciado: 'O que faz SELECT COUNT(*) FROM t e COUNT(*) FROM u?', alternativas: { A: 'conta', B: 'soma' } }] }
  },
  {
    nome: 'Gabarito: "1. A lei diz..." não é lido como resposta A',
    questoes: '1. P?\nA) a\nB) b',
    gabarito: '1. A lei diz que o correto é B.\n1. B',
    esperado: { questoes: [{ resposta: 'B' }] }
  },
  {
    nome: 'Número e letra em negrito continuam reconhecidos (v2.5.0)',
    questoes: '**1.** P?\nA) a\n**B)** b',
    gabarito: '**1. B**',
    esperado: { questoes: [{ numero: 1, enunciado: 'P?', alternativas: { A: 'a', B: 'b' }, resposta: 'B' }] }
  },
  {
    nome: 'Comentário do gabarito continua na linha seguinte',
    questoes: '1. P?\nA) a\nB) b',
    gabarito: '1. B — porque sim.\nContinua o comentário.',
    esperado: { questoes: [{ resposta: 'B', comentario: 'porque sim. Continua o comentário.' }] }
  }
];
