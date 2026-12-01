/* Execute: node tests/validar-questoes.cjs
 * Valida os capítulos de Geografia e Matemática, sem dependências extras.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const fail = message => { throw new Error(message); };
const sources = [
  'questions-luiza-geografia-cap7.js',
  'questions-luiza-geografia-cap8.js',
  'questions-luiza-matematica.js'
];
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const source of sources) {
  vm.runInContext(fs.readFileSync(path.join(root, source), 'utf8'), sandbox, { filename: source });
}
const chapters = sandbox.window.CHAPTERS || [];
if (chapters.length !== 3) fail('São esperados dois capítulos de Geografia e uma revisão de Matemática.');
const ids = new Set();
for (let chapNo = 7; chapNo <= 8; chapNo++) {
  const index = chapNo - 7;
  const chap = chapters[index];
  if (chap.id !== `geografia-capitulo-${chapNo}-recuperacao`) fail('ID ou ordem do capítulo incorretos.');
  if (chap.titulo !== `Capítulo ${chapNo} (recuperação)`) fail('Título incorreto.');
  if (!Array.isArray(chap.alunos) || chap.alunos.length !== 1 || chap.alunos[0] !== 'luiza') fail('Acesso deve ser exclusivo de Luiza.');
  if (!Array.isArray(chap.questoes) || chap.questoes.length !== 25) fail('Cada capítulo precisa ter 25 questões.');
  for (let i=0; i<25; i++) {
    const question=chap.questoes[i];
    const number=25*index+i+1;
    const expectedId=`luiza-geografia-${String(number).padStart(2,'0')}`;
    if (question.id !== expectedId || ids.has(question.id)) fail('ID de questão ausente ou duplicado: '+expectedId);
    ids.add(question.id);
    if (!question.enunciado?.trim() || !question.resolucao?.trim() || !question.assunto?.trim()) fail('Enunciado, assunto ou resolução ausente: '+expectedId);
    if (question.tipo==='multipla_escolha') {
      if (!Array.isArray(question.alternativas) || question.alternativas.length!==4 ||
          !Number.isInteger(question.correta) || question.correta<0 || question.correta>=4) fail('Alternativas inválidas: '+expectedId);
    } else if (question.tipo==='sequencia') {
      if (!Array.isArray(question.itens) || !Array.isArray(question.valoresResposta) || !Array.isArray(question.respostasCorretas) ||
          question.itens.length !== question.respostasCorretas.length ||
          question.respostasCorretas.some(v=>!question.valoresResposta.includes(v))) fail('Associação inválida: '+expectedId);
    } else if (question.tipo!=='aberta') fail('Tipo inválido: '+expectedId);
  }
}
const math = chapters[2];
if (math.id !== 'revisao-matematica-7ano-proporcao' ||
    math.titulo !== 'Revisão de Matemática' ||
    math.alunos.length !== 1 || math.alunos[0] !== 'luiza') fail('A revisão de Matemática precisa ser exclusiva de Luiza.');
if (!Array.isArray(math.questoes) || math.questoes.length !== 30) fail('A revisão de Matemática precisa ter 30 questões.');
let mcqCount = 0, openCount = 0;
for (let i=0; i<30; i++) {
  const question = math.questoes[i];
  const expectedId = `luiza-matematica-proporcao-${String(i+1).padStart(2,'0')}`;
  if (question.id !== expectedId || ids.has(question.id)) fail('ID de Matemática duplicado/inválido: '+expectedId);
  ids.add(question.id);
  if (!question.enunciado?.trim() || !question.resolucao?.trim()) fail('Enunciado/resolução ausente: '+expectedId);
  if (question.tipo === 'multipla_escolha') {
    mcqCount++;
    if (!Array.isArray(question.alternativas) || question.alternativas.length!==4 ||
        !Number.isInteger(question.correta) || question.correta<0 || question.correta>=4) fail('Questão objetiva inválida: '+expectedId);
  } else if (question.tipo === 'aberta') openCount++;
  else fail('Tipo de questão de Matemática inesperado: '+expectedId);
}
if (mcqCount !== 2 || openCount !== 28) fail('Distribuição de tipos de Matemática incorreta.');
if (math.questoes[9].correta !== 0 || math.questoes[18].correta !== 2) fail('Gabarito de múltipla escolha de Matemática incorreto.');
if (ids.size !== 80) fail('Esperadas 80 questões.');
for (const p of ['questions-luiza-23-11.js','questions-anderson-historia.js','questions-anderson-23-11.js','questions.js']) {
  if (fs.existsSync(path.join(root,p))) fail('Arquivo antigo ainda presente: '+p);
}
for (const p of ['index.html','capitulos.html','quiz.html','resultado.html']) {
  const html=fs.readFileSync(path.join(root,p),'utf8');
  if (sources.some(s=>!html.includes('src="'+s+'"')) ||
      /src="questions-(?:anderson|luiza-23-11)/.test(html)) fail('Scripts de atividades incorretos em '+p);
}
console.log('OK: Geografia 7/8 (25 + 25) e Matemática (30), 80 questões, IDs e gabaritos válidos.');
