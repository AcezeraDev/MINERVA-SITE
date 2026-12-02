import test from "node:test";
import assert from "node:assert/strict";
import { FORMULAS, buscarFormulas, resolverFormula } from "../shared/formulas.mjs";
import { converter } from "../shared/conversor.mjs";
import { diagnosticoSimulado, enemParaQuiz, formatarDuracao } from "../shared/simulado.mjs";
import { buscarRepertorios, eixoDoBanco, evolucaoCompetencias, REPERTORIOS } from "../shared/repertorios.mjs";
import { DESAFIOS, codigoTesteJs, paginaComChecagens, saidaConfere, valoresIguais } from "../shared/oficina.mjs";
import { chaveTema, diasAte, progressoTrilha, sugestoesDaSemana } from "../shared/trilha.mjs";
import {
  compartilharDificuldades,
  criarTurma,
  dificuldadesDoCaderno,
  entrarNaTurma,
  mapaDeCalor,
  marcarMissao,
  postarMissao,
  sairDaTurma,
  vistaTurma,
} from "../shared/turmas.mjs";
import { codigoXp, gamificationStats, totalXp } from "../shared/xp.mjs";

const formula = (id) => FORMULAS.find((f) => f.id === id);

test("formulário vivo: resolve qualquer letra isolada e mostra o passo a passo", () => {
  const r = resolverFormula(formula("vel-media"), "dt", { ds: "100", v: "20" });
  assert.equal(r.ok, true);
  assert.equal(r.valor, 5);
  assert.deepEqual(r.passos, ["dt = ds/v", "dt = 100/20", "dt = 5 s"]);
  assert.equal(resolverFormula(formula("juros-compostos"), "M", { C: "1000", i: "0,05", t: "2" }).valor, 1102.5);
  assert.equal(resolverFormula(formula("clapeyron"), "T", { P: "1", V: "22,4", n: "1", R: "0,082" }).ok, true);
  assert.equal(resolverFormula(formula("vel-media"), "v", { ds: "10" }).ok, false);
  assert.match(resolverFormula(formula("vel-media"), "v", { ds: "10", dt: "0" }).erro, /impossível/);
  // toda forma isolada é uma conta válida
  for (const f of FORMULAS) {
    for (const alvo of Object.keys(f.resolve)) {
      const valores = Object.fromEntries(f.vars.map((v) => [v.id, "3"]));
      const r2 = resolverFormula(f, alvo, valores);
      assert.ok(r2.ok || /impossível/.test(r2.erro), `${f.id}/${alvo}: ${r2.erro}`);
    }
  }
  assert.ok(buscarFormulas("mol").some((f) => f.id === "mol"));
  assert.ok(buscarFormulas("", "Química").every((f) => f.materia === "Química"));
});

test("conversor: proporcional e temperatura", () => {
  assert.equal(converter("velocidade", 72, "km/h", "m/s"), 20);
  assert.equal(Math.round(converter("temperatura", 100, "C", "F")), 212);
  assert.equal(Math.round(converter("temperatura", 0, "C", "K") * 100) / 100, 273.15);
  assert.equal(converter("energia", 1, "kcal", "cal"), 1000);
  assert.ok(Number.isNaN(converter("velocidade", 1, "km/h", "kg")));
});

test("simulado ENEM: questão oficial vira questão do caderno e o diagnóstico separa por área", () => {
  const quiz = enemParaQuiz({ texto_base: "Texto ![fig](https://x/y.png)", comando: "Qual?", alternativas: [{ letra: "A", texto: "a" }, { letra: "B", texto: "b" }, { letra: "C", texto: "c" }, { letra: "D", texto: "d" }, { letra: "E", texto: "e" }], gabarito: "C", fonte: "ENEM 2022, Questão 140" });
  assert.equal(quiz.correct, 2);
  assert.equal(quiz.options.length, 5);
  assert.match(quiz.question, /\[figura\]/);
  const d = diagnosticoSimulado(
    [{ area: "matematica", gabarito: "A" }, { area: "matematica", gabarito: "B" }, { area: "linguagens", gabarito: "C" }],
    ["A", null, "D"],
    [100, 400, 300],
  );
  assert.equal(d.acertos, 1);
  assert.equal(d.emBranco, 1);
  assert.equal(d.media, 267);
  assert.equal(d.ritmo, "lento");
  assert.equal(d.areas.find((a) => a.area === "matematica").acertos, 1);
  assert.equal(d.lentas[0].indice, 1);
  assert.equal(formatarDuracao(125), "2min05s");
});

test("redação: evolução C1–C5 aponta a competência travada e o banco filtra por eixo", () => {
  const ev = evolucaoCompetencias([
    [120, 120, 120, 120, 120],
    [160, 120, 120, 140, 120],
    [160, 160, 140, 140, 120],
  ]);
  assert.equal(ev.total, 3);
  assert.equal(ev.competencias[4].travada, true);
  assert.match(ev.resumo, /C1 foi de 120 → 160/);
  assert.match(ev.resumo, /C5/);
  assert.equal(evolucaoCompetencias([]).total, 0);
  assert.equal(eixoDoBanco("Tecnologia e sociedade"), "Tecnologia");
  assert.ok(buscarRepertorios({ eixo: "Saúde" }).every((r) => r.eixos.includes("Saúde")));
  assert.ok(buscarRepertorios({ busca: "vacina" }).some((r) => r.id === "revolta-vacina"));
  assert.equal(new Set(REPERTORIOS.map((r) => r.id)).size, REPERTORIOS.length);
});

test("oficina: comparação de saída tolera prompt mas não número colado", () => {
  assert.equal(saidaConfere("Digite: 7.5\n", "7.5"), true);
  assert.equal(saidaConfere("10", "0"), false);
  assert.equal(saidaConfere("3 x 1 = 3\n3 x 2 = 6", "3 x 1 = 3\n3 x 2 = 6"), true);
  assert.equal(saidaConfere("", "SIM"), false);
  assert.equal(valoresIguais({ a: 2, b: 1 }, { b: 1, a: 2 }), true);
  assert.equal(valoresIguais([1, 2], [2, 1]), false);
  assert.match(codigoTesteJs("function f(x){return x}", "f", [3]), /f\(\.\.\.\[3\]\)/);
  assert.match(paginaComChecagens("<body></body>", [{ descricao: "x", js: "true" }], "tok"), /tok[\s\S]*<\/body>/);
  for (const d of DESAFIOS) {
    assert.ok(d.dicas.length >= 2, d.id);
    if (d.linguagem === "html") assert.ok(d.checagens?.length, d.id);
    else assert.ok(d.testes?.length, d.id);
    if (d.linguagem === "javascript") assert.ok(d.funcao, d.id);
  }
  assert.equal(new Set(DESAFIOS.map((d) => d.id)).size, DESAFIOS.length);
});

test("xp: desafio de código conta com teto por dia e dica tira XP", () => {
  assert.equal(codigoXp("iniciante"), 10);
  assert.equal(codigoXp("avancado", 1), 22);
  assert.equal(codigoXp("intermediario", 9), 5);
  const agora = Date.now();
  const sessoes = Array.from({ length: 10 }, (_, i) => ({ kind: "Código", xpEarned: 25, createdAt: agora - i }));
  const stats = gamificationStats({ sessions: sessoes }, agora);
  assert.equal(stats.codigos, 10);
  assert.equal(stats.codigoXp, 8 * 25);
  assert.ok(totalXp(stats) >= 200);
});

test("trilha: dias até a prova, progresso por área e sugestões intercaladas", () => {
  const hoje = new Date(2026, 11, 1, 15).getTime();
  assert.equal(diasAte("2026-12-13", hoje), 12);
  assert.equal(diasAte("2026-11-30", hoje), -1);
  const feitos = [chaveTema("matematica", "Probabilidade"), chaveTema("matematica", "Porcentagem e juros")];
  const p = progressoTrilha(feitos);
  assert.equal(p.areas.find((a) => a.id === "matematica").ok, 2);
  assert.equal(p.ok, 2);
  const s = sugestoesDaSemana([], 4);
  assert.equal(new Set(s.map((x) => x.area)).size, 4);
});

test("turmas: professor posta, aluno conclui e o mapa de calor não expõe nomes", () => {
  const agora = 1_000;
  const turma = criarTurma({ codigo: "ABCDEF", nome: " 3º B ", professor: { id: "prof", nome: "Roberta" }, agora });
  assert.equal(turma.nome, "3º B");
  assert.equal(entrarNaTurma(turma, { id: "prof", nome: "Roberta" }, agora).professor, true);
  assert.equal(entrarNaTurma(turma, { id: "a1", nome: "Ana" }, agora).novo, true);
  assert.equal(entrarNaTurma(turma, { id: "a2", nome: "Bia" }, agora).novo, true);
  assert.equal(postarMissao(turma, "a1", { titulo: "Lista 1" }, { id: "m0", agora }).ok, false);
  const post = postarMissao(turma, "prof", { tipo: "lista", titulo: "Lista 1", assunto: "Estequiometria", prazo: "2026-12-10" }, { id: "m1", agora });
  assert.equal(post.ok, true);
  assert.equal(postarMissao(turma, "prof", { titulo: "x" }, { id: "m2", agora }).ok, false);
  assert.equal(marcarMissao(turma, "a1", "m1", true).ok, true);
  assert.equal(marcarMissao(turma, "intruso", "m1", true).ok, false);
  compartilharDificuldades(turma, "a1", { Estequiometria: 3, "Funções": 1 }, agora);
  compartilharDificuldades(turma, "a2", { estequiometria: 2 }, agora);
  const calor = mapaDeCalor(turma);
  assert.equal(calor.compartilharam, 2);
  assert.equal(calor.linhas[0].alunos, 2);
  assert.equal(calor.linhas[0].erros, 5);
  assert.equal(calor.linhas[0].intensidade, 1);
  const prof = vistaTurma(turma, "prof");
  assert.equal(prof.souProfessor, true);
  assert.equal(prof.missoes[0].feitos, 1);
  assert.ok(!JSON.stringify(prof.calor).includes("Ana"));
  const aluno = vistaTurma(turma, "a2");
  assert.equal(aluno.alunos, undefined);
  assert.equal(aluno.calor, undefined);
  assert.equal(aluno.missoes[0].feitaPorMim, false);
  compartilharDificuldades(turma, "a2", {}, agora);
  assert.equal(mapaDeCalor(turma).compartilharam, 1);
  sairDaTurma(turma, "a1");
  assert.equal(turma.missoes[0].feitosPor.length, 0);
  assert.deepEqual(dificuldadesDoCaderno([{ assunto: "Física", status: "novo" }, { assunto: "Física", status: "dominado" }, { assunto: "ENEM · Matemática", status: "estudado" }]), { "Física": 1, "ENEM Matemática": 1 });
});
