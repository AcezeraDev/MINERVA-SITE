// Modo Professor / Turmas (aba #/turmas, dez/2026): regras puras usadas pelo
// servidor (data-server.mjs) e pelos testes. O servidor só guarda e busca.
//
// Privacidade: o professor vê quem está na turma, quem concluiu cada missão e
// o MAPA DE DIFICULDADES agregado (quantos alunos erram cada assunto). Ele
// nunca vê conversas com a Mine, notas individuais nem o caderno de erros de
// ninguém: o aluno escolhe compartilhar só a contagem de erros por assunto.

import { codigoSalaValido, novoCodigoSala } from "./sala.mjs";

export const TURMA_MAX_ALUNOS = 60;
export const TURMA_MAX_MISSOES = 60;
export const TURMA_MAX_ASSUNTOS = 30;
export const TIPOS_MISSAO = ["missao", "lista", "redacao"];

export { codigoSalaValido as codigoTurmaValido, novoCodigoSala as novoCodigoTurma };

const texto = (valor, max) => String(valor ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const textoLongo = (valor, max) => String(valor ?? "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);

export function limparNomeTurma(nome) {
  return texto(nome, 60) || "Minha turma";
}

export function criarTurma({ codigo, nome, professor, agora }) {
  return {
    codigo,
    nome: limparNomeTurma(nome),
    criadoEm: agora,
    professorId: professor.id,
    professorNome: texto(professor.nome, 60),
    alunos: [],
    missoes: [],
    dificuldades: {},
  };
}

export function entrarNaTurma(turma, aluno, agora) {
  if (turma.professorId === aluno.id) return { ok: true, novo: false, professor: true };
  const ja = turma.alunos.find((a) => a.id === aluno.id);
  if (ja) {
    ja.nome = texto(aluno.nome, 60) || ja.nome;
    return { ok: true, novo: false };
  }
  if (turma.alunos.length >= TURMA_MAX_ALUNOS) return { ok: false, erro: `A turma já tem ${TURMA_MAX_ALUNOS} alunos.` };
  turma.alunos.push({ id: aluno.id, nome: texto(aluno.nome, 60) || "Aluno", entrouEm: agora });
  return { ok: true, novo: true };
}

export function sairDaTurma(turma, alunoId) {
  const antes = turma.alunos.length;
  turma.alunos = turma.alunos.filter((a) => a.id !== alunoId);
  delete turma.dificuldades[alunoId];
  for (const missao of turma.missoes) missao.feitosPor = (missao.feitosPor || []).filter((id) => id !== alunoId);
  return { ok: antes !== turma.alunos.length };
}

/** Data AAAA-MM-DD válida ou vazio. */
function prazoLimpo(prazo) {
  const valor = String(prazo || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(valor) && !Number.isNaN(Date.parse(`${valor}T12:00:00`)) ? valor : "";
}

export function postarMissao(turma, professorId, dados, { id, agora }) {
  if (turma.professorId !== professorId) return { ok: false, erro: "Só o professor da turma pode postar." };
  const titulo = texto(dados?.titulo, 120);
  if (titulo.length < 3) return { ok: false, erro: "Dê um título para a missão." };
  if (turma.missoes.length >= TURMA_MAX_MISSOES) return { ok: false, erro: "Muitas missões: apague as antigas antes." };
  const tipo = TIPOS_MISSAO.includes(dados?.tipo) ? dados.tipo : "missao";
  const missao = { id, tipo, titulo, descricao: textoLongo(dados?.descricao, 1500), assunto: texto(dados?.assunto, 80), prazo: prazoLimpo(dados?.prazo), criadoEm: agora, feitosPor: [] };
  turma.missoes.unshift(missao);
  return { ok: true, missao };
}

export function apagarMissao(turma, professorId, missaoId) {
  if (turma.professorId !== professorId) return { ok: false, erro: "Só o professor da turma pode apagar." };
  const antes = turma.missoes.length;
  turma.missoes = turma.missoes.filter((m) => m.id !== missaoId);
  return { ok: antes !== turma.missoes.length };
}

export function marcarMissao(turma, alunoId, missaoId, feita) {
  if (!turma.alunos.some((a) => a.id === alunoId)) return { ok: false, erro: "Você não está nesta turma." };
  const missao = turma.missoes.find((m) => m.id === missaoId);
  if (!missao) return { ok: false, erro: "Essa missão não existe mais." };
  const lista = new Set(missao.feitosPor || []);
  if (feita) lista.add(alunoId);
  else lista.delete(alunoId);
  missao.feitosPor = [...lista];
  return { ok: true };
}

/**
 * Contagem de erros por assunto que o aluno decidiu compartilhar.
 * `assuntos` = { "Estequiometria": 3, ... } (inteiros, no máximo 30 assuntos).
 * Mandar vazio apaga o que estava compartilhado.
 */
export function compartilharDificuldades(turma, alunoId, assuntos, agora) {
  if (!turma.alunos.some((a) => a.id === alunoId)) return { ok: false, erro: "Você não está nesta turma." };
  const limpo = {};
  for (const [nome, valor] of Object.entries(assuntos && typeof assuntos === "object" ? assuntos : {}).slice(0, TURMA_MAX_ASSUNTOS)) {
    const assunto = texto(nome, 60);
    const erros = Math.max(0, Math.min(99, Math.floor(Number(valor) || 0)));
    if (assunto && erros > 0) limpo[assunto] = (limpo[assunto] || 0) + erros;
  }
  if (Object.keys(limpo).length) turma.dificuldades[alunoId] = { assuntos: limpo, em: agora };
  else delete turma.dificuldades[alunoId];
  return { ok: true };
}

function chaveAssunto(nome) {
  return String(nome || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/**
 * Mapa de calor da turma: por assunto, quantos alunos têm erro e a soma de
 * erros, ordenado do mais crítico. Assuntos com o mesmo nome (sem acento e
 * maiúscula) se juntam. Sem nomes de aluno.
 */
export function mapaDeCalor(turma) {
  const porAssunto = new Map();
  const ids = new Set(turma.alunos.map((a) => a.id));
  for (const [alunoId, registro] of Object.entries(turma.dificuldades || {})) {
    if (!ids.has(alunoId)) continue;
    for (const [nome, erros] of Object.entries(registro?.assuntos || {})) {
      const chave = chaveAssunto(nome);
      const atual = porAssunto.get(chave) || { assunto: nome, alunos: 0, erros: 0 };
      atual.alunos += 1;
      atual.erros += Number(erros) || 0;
      porAssunto.set(chave, atual);
    }
  }
  const compartilharam = Object.keys(turma.dificuldades || {}).filter((id) => ids.has(id)).length;
  const linhas = [...porAssunto.values()]
    .map((linha) => ({ ...linha, intensidade: compartilharam ? linha.alunos / compartilharam : 0 }))
    .sort((a, b) => b.alunos - a.alunos || b.erros - a.erros)
    .slice(0, 20);
  return { compartilharam, totalAlunos: turma.alunos.length, linhas };
}

/** O que cada um recebe: o professor vê a turma toda; o aluno, só o que é dele. */
export function vistaTurma(turma, euId) {
  const professor = turma.professorId === euId;
  const base = {
    codigo: turma.codigo,
    nome: turma.nome,
    professorNome: turma.professorNome,
    souProfessor: professor,
    totalAlunos: turma.alunos.length,
    criadoEm: turma.criadoEm,
  };
  const missoes = turma.missoes.map((m) => ({
    id: m.id,
    tipo: m.tipo,
    titulo: m.titulo,
    descricao: m.descricao,
    assunto: m.assunto,
    prazo: m.prazo,
    criadoEm: m.criadoEm,
    feitos: (m.feitosPor || []).length,
    feitaPorMim: (m.feitosPor || []).includes(euId),
  }));
  if (professor) {
    return {
      ...base,
      missoes,
      alunos: turma.alunos.map((a) => ({ id: a.id, nome: a.nome, entrouEm: a.entrouEm, compartilhou: Boolean(turma.dificuldades?.[a.id]) })),
      calor: mapaDeCalor(turma),
    };
  }
  return { ...base, missoes, compartilhando: Boolean(turma.dificuldades?.[euId]) };
}

/** Resumo para a lista "minhas turmas". */
export function resumoTurma(turma, euId) {
  const professor = turma.professorId === euId;
  const pendentes = professor ? 0 : turma.missoes.filter((m) => !(m.feitosPor || []).includes(euId)).length;
  return { codigo: turma.codigo, nome: turma.nome, professorNome: turma.professorNome, souProfessor: professor, totalAlunos: turma.alunos.length, pendentes, missoes: turma.missoes.length };
}

export function participa(turma, euId) {
  return turma.professorId === euId || turma.alunos.some((a) => a.id === euId);
}

/**
 * Do caderno de erros (aba Provas) para a contagem por assunto que o aluno
 * pode compartilhar: só erros ainda não dominados.
 */
export function dificuldadesDoCaderno(caderno) {
  const contagem = {};
  for (const item of Array.isArray(caderno) ? caderno : []) {
    if (!item || item.status === "dominado") continue;
    const assunto = texto(item.assunto, 60).replace(/^ENEM · /, "ENEM ");
    if (!assunto) continue;
    contagem[assunto] = (contagem[assunto] || 0) + 1;
  }
  return contagem;
}
