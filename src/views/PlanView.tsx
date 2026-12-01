import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpen, Brain, CalendarCheck, CalendarDays, CalendarPlus, Check, CheckCircle2, Flame, Loader2, Pencil, Plus, Sparkles, Target, Trash2, Wand2, X, Zap } from "lucide-react";
import { celebrate, mineSays } from "../caderno";
import { Reveal, Stagger, StaggerItem, ease, spring } from "../motion";
import { EmptyState, GlassCard, HeroCard, PageHeader, Pill, PrimaryButton, SecondaryButton, SectionTitle, addDays, dateLabel, go, iconMap, normalizeText, requestAiTask, shortDate, shortDateWithYear, today, uid, useMemoUserData, type AppData, type Subject, type Task, type User } from "../main";

type PlanPace = "leve" | "normal" | "intenso";

const planPaceSteps: Record<PlanPace, string[]> = {
  leve: ["Revisar teoria", "Resolver exercícios"],
  normal: ["Revisar teoria", "Resolver exercícios", "Fazer resumo"],
  intenso: ["Revisar teoria", "Resolver exercícios", "Fazer resumo", "Revisão final"],
};

/**
 * Quantas tarefas o plano tem, pelo ritmo. Antes o ritmo virava só uma frase
 * no pedido e a Mine fazia sempre uma tarefa por dia: Normal e Intenso davam o
 * mesmo plano (relatório de QA de 16/11). Agora o total é um número, pedido à
 * Mine e conferido na volta.
 */
const planPaceRate: Record<PlanPace, number> = { leve: 0.5, normal: 1, intenso: 2 };
const planPaceDaily: Record<PlanPace, string> = {
  leve: "uma tarefa a cada 2 dias",
  normal: "cerca de 1 tarefa por dia",
  intenso: "cerca de 2 tarefas por dia",
};
function planTarget(pace: PlanPace, days: number, subjects: number) {
  const scale = Math.max(1, subjects / 2);
  const raw = Math.round(days * planPaceRate[pace] * scale);
  const minimum = Math.max(1, subjects) * (pace === "leve" ? 1 : pace === "normal" ? 2 : 3);
  return Math.min(Math.max(raw, minimum), Math.min(80, days * 4));
}
function planPaceHint(pace: PlanPace, days: number, subjects: number) {
  const total = planTarget(pace, days, Math.max(subjects, 1));
  return `${total} ${total === 1 ? "tarefa" : "tarefas"} · ${planPaceDaily[pace]}`;
}

function parsePlanText(text: string, subjects: Subject[], maxDays: number): Array<{ subjectId: string; title: string; note: string; day: number }> {
  type PlanRow = { subjectId: string; title: string; note: string; day: number };
  const rows: PlanRow[] = [];
  let previous: PlanRow | null = null;
  // quando o modelo escreve "### DIA 2" como cabeçalho, as linhas seguintes
  // vêm sem o prefixo e herdam esse dia
  let headingDay = 0;

  const findSubject = (value: string) => {
    const name = normalizeText(value);
    return (
      subjects.find((item) => normalizeText(item.name) === name) ||
      subjects.find((item) => normalizeText(item.name).includes(name) || name.includes(normalizeText(item.name)))
    );
  };

  const build = (day: number, rawSubject: string, rawTitle: string, rawNote: string): PlanRow | null => {
    const subject = findSubject(rawSubject);
    const title = rawTitle.trim().slice(0, 120);
    if (!subject || !title) return null;
    const row: PlanRow = {
      subjectId: subject.id,
      title,
      note: rawNote.trim().slice(0, 160),
      day: Math.min(Math.max(day || 1, 1), maxDays),
    };
    rows.push(row);
    return row;
  };

  for (const raw of text.split(/\r?\n/)) {
    // o negrito precisa cair antes do marcador de lista, senão "**DIA" vira "*DIA"
    const line = raw.trim().replace(/\*\*/g, "").replace(/^[-*•]\s*/, "").replace(/^#+\s*/, "").trim();

    const full = line.match(/^DIA\s*(\d+)\s*\|([^|]+)\|([^|]+)(?:\|(.+))?$/i);
    if (full) {
      previous = build(Number(full[1]), full[2], full[3], full[4] || "");
      continue;
    }

    const heading = line.match(/^DIA\s*(\d+)\s*[:\-–]?\s*$/i);
    if (heading) {
      headingDay = Number(heading[1]);
      previous = null;
      continue;
    }

    const bare = headingDay ? line.match(/^([^|]+)\|([^|]+)(?:\|(.+))?$/) : null;
    if (bare) {
      previous = build(headingDay, bare[1], bare[2], bare[3] || "");
      continue;
    }

    // vários modelos quebram o último campo para a linha de baixo em vez de
    // usar o pipe — aproveita essa linha como detalhe em vez de perdê-la
    if (previous && !previous.note && line.length > 8 && !/^[-–—]{3,}$/.test(line)) {
      previous.note = line.slice(0, 160);
    }
    previous = null;
  }
  return rows.slice(0, 80);
}

function PlanGenerationAnimation({ subjects, days, pace }: { subjects: Subject[]; days: number; pace: PlanPace }) {
  const previewSubjects = subjects.slice(0, 4);
  const paceLabel = pace === "leve" ? "ritmo leve" : pace === "intenso" ? "ritmo intenso" : "ritmo equilibrado";

  return (
    <motion.div
      key="mine-plan-builder"
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.99 }}
      transition={{ duration: 0.38, ease: ease.out }}
      className="mine-plan-builder mt-5 overflow-hidden rounded-[1.05rem] border border-mint/20 bg-mint/[0.045] p-5 sm:p-6"
    >
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="mine-plan-core" aria-hidden>
          <span className="mine-plan-orbit mine-plan-orbit-one" />
          <span className="mine-plan-orbit mine-plan-orbit-two" />
          <Brain className="relative z-10 h-6 w-6 text-mint" />
        </div>
        <p className="mt-4 font-display text-xl font-black tracking-[-.025em] text-white">A Mine está desenhando seu caminho</p>
        <p className="mt-1 max-w-md text-[13px] font-bold leading-5 text-white/48">
          Conectando {subjects.length} {subjects.length === 1 ? "matéria" : "matérias"} em {days} dias, com {paceLabel}.
        </p>
      </div>

      <div className="relative z-10 mt-6 grid gap-4 sm:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] sm:items-center">
        <div className="flex flex-wrap justify-center gap-2 sm:flex-col sm:items-stretch">
          {previewSubjects.map((subject, index) => (
            <div
              key={subject.id}
              className="mine-plan-subject inline-flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-left"
              style={{ "--plan-delay": `${index * 180}ms` } as React.CSSProperties}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subject.color }} />
              <span className="truncate text-xs font-black text-white/70">{subject.name}</span>
            </div>
          ))}
          {subjects.length > previewSubjects.length ? (
            <span className="self-center text-[11px] font-black uppercase tracking-[.12em] text-white/32 sm:self-start">
              +{subjects.length - previewSubjects.length} matérias
            </span>
          ) : null}
        </div>

        <div className="mine-plan-timeline rounded-2xl border border-white/[0.08] bg-black/20 p-4" aria-hidden>
          {[0, 1, 2].map((index) => (
            <div key={index} className="mine-plan-row" style={{ "--plan-delay": `${index * 320}ms` } as React.CSSProperties}>
              <span className="mine-plan-day">{index + 1}</span>
              <span className="mine-plan-bar mine-plan-bar-main" />
              <span className="mine-plan-bar mine-plan-bar-short" />
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-4">
        {["Analisando", "Distribuindo", "Ajustando"].map((label, index) => (
          <div key={label} className="mine-plan-step" style={{ "--plan-delay": `${index * 700}ms` } as React.CSSProperties}>
            <span className="mine-plan-step-dot" />
            <span className="truncate text-[10px] font-black uppercase tracking-[.1em] text-white/38 sm:text-[11px]">{label}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function PlanView({ data, update, user, notify }: { data: ReturnType<typeof useMemoUserData>; update: (next: (draft: AppData) => AppData) => void; user: User; notify: (message: string) => void }) {
  const [selected, setSelected] = useState<string[]>(() => data.subjects.map((item) => item.id));
  const [days, setDays] = useState(14);
  const [pace, setPace] = useState<PlanPace>("normal");
  const [draft, setDraft] = useState<Task[]>([]);
  const [fromMine, setFromMine] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  // Montagem manual do cronograma, sem passar pela IA (sugestão do brenasso).
  const [manualOpen, setManualOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualSubject, setManualSubject] = useState("");
  const [manualDay, setManualDay] = useState(1);
  // Plano que voltou da agenda para edição: ao salvar, mantém o mesmo id.
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const chosen = data.subjects.filter((item) => selected.includes(item.id));
  const target = planTarget(pace, days, chosen.length);

  // O último plano salvo, reconhecido pelas tarefas que levam o mesmo planId.
  const savedPlan = (() => {
    const byPlan = new Map<string, Task[]>();
    for (const task of data.tasks) {
      if (!task.planId) continue;
      byPlan.set(task.planId, [...(byPlan.get(task.planId) || []), task]);
    }
    let latest: { id: string; tasks: Task[]; createdAt: number } | null = null;
    for (const [id, tasks] of byPlan) {
      const createdAt = Math.max(...tasks.map((task) => task.createdAt));
      if (!latest || createdAt > latest.createdAt) latest = { id, tasks, createdAt };
    }
    return latest;
  })();

  function editSavedPlan() {
    if (!savedPlan) return;
    const pending = savedPlan.tasks.filter((task) => !task.done);
    const ids = new Set(pending.map((task) => task.id));
    update((current) => ({ ...current, tasks: current.tasks.filter((task) => !ids.has(task.id)) }));
    setDraft(pending.map((task) => ({ ...task, id: uid("draft") })).sort((a, b) => a.dueAt - b.dueAt));
    setFromMine(false);
    setEditingPlanId(savedPlan.id);
    setConfirmRemove(false);
    notify("O plano voltou para cá. Ajuste e salve de novo na agenda.");
  }

  function removeSavedPlan() {
    if (!savedPlan) return;
    if (!confirmRemove) {
      setConfirmRemove(true);
      return;
    }
    const pending = savedPlan.tasks.filter((task) => !task.done);
    const ids = new Set(pending.map((task) => task.id));
    update((current) => ({ ...current, tasks: current.tasks.filter((task) => !ids.has(task.id)) }));
    setConfirmRemove(false);
    notify(`${pending.length} ${pending.length === 1 ? "tarefa do plano saiu" : "tarefas do plano saíram"} da agenda.`);
  }
  const allSelected = selected.length === data.subjects.length && data.subjects.length > 0;

  function toDraft(rows: Array<{ subjectId: string; title: string; note: string; day: number }>): Task[] {
    return rows
      .map((row) => ({
        id: uid("draft"),
        userId: user.id,
        subjectId: row.subjectId,
        title: row.title,
        note: row.note,
        dueAt: addDays(row.day),
        done: false,
        createdAt: Date.now(),
      }))
      .sort((a, b) => a.dueAt - b.dueAt);
  }

  function materialFor(subjectId: string, step: number) {
    const materials = data.materials.filter((item) => item.subjectId === subjectId);
    const pool = materials.filter((item) => !item.studied).length ? materials.filter((item) => !item.studied) : materials;
    return pool.length ? pool[step % pool.length] : undefined;
  }

  /** `count` tarefas alternando matérias e etapas, espalhadas do dia 1 ao último. */
  function quickRows(count: number) {
    const steps = planPaceSteps[pace];
    const rows: Array<{ subjectId: string; title: string; note: string; day: number }> = [];
    for (let slot = 0; slot < count; slot += 1) {
      const subject = chosen[slot % chosen.length];
      // a etapa avança junto com o tempo: teoria no começo, revisão no fim
      const stepIndex = Math.min(steps.length - 1, Math.floor((slot / Math.max(count, 1)) * steps.length));
      const day = Math.min(days, 1 + Math.floor((slot * (days - 1)) / Math.max(count - 1, 1)));
      rows.push({
        subjectId: subject.id,
        title: `${steps[stepIndex]}: ${subject.name}`,
        note: materialFor(subject.id, slot)?.title || "",
        day,
      });
    }
    return rows;
  }

  function generateQuick() {
    if (!chosen.length) return;
    setError("");
    setDraft(toDraft(quickRows(target)));
    setFromMine(false);
  }

  /** Confere o total que a Mine devolveu: corta o excesso por igual e completa a falta. */
  function fitToTarget(rows: Array<{ subjectId: string; title: string; note: string; day: number }>) {
    if (rows.length > Math.ceil(target * 1.25)) {
      const sorted = [...rows].sort((a, b) => a.day - b.day);
      return Array.from({ length: target }, (_, index) => sorted[Math.floor((index * sorted.length) / target)]);
    }
    if (rows.length < Math.floor(target * 0.8)) {
      return [...rows, ...quickRows(target - rows.length)];
    }
    return rows;
  }

  function generateWithMine() {
    if (generating || !chosen.length) return;
    setGenerating(true);
    setError("");
    const contextLines = chosen.map((subject) => {
      const materials = data.materials.filter((item) => item.subjectId === subject.id);
      const pending = materials.filter((item) => !item.studied).map((item) => item.title);
      const studied = materials.filter((item) => item.studied).map((item) => item.title);
      return `- ${subject.name}: para estudar: ${pending.slice(0, 8).join("; ") || "nenhum conteudo cadastrado"}${studied.length ? ` | ja estudados: ${studied.slice(0, 5).join("; ")}` : ""}`;
    });
    const context = [
      `Total de dias ate a prova: ${days} (o dia ${days} e a vespera da prova).`,
      `Ritmo desejado: ${pace}. Crie EXATAMENTE ${target} tarefas no total (${planPaceDaily[pace]}), somando todas as materias. Pode haver dias sem tarefa e dias com mais de uma.`,
      "Materias e conteudos:",
      ...contextLines,
    ].join("\n");
    requestAiTask({ task: "plan", prompt: `Monte um plano de estudos de ${days} dias para: ${chosen.map((item) => item.name).join(", ")}.`, context })
      .then((text) => {
        const rows = parsePlanText(text, chosen, days);
        if (!rows.length) {
          setError("A Mine não conseguiu montar o plano agora. Tente de novo ou use o plano rápido.");
          return;
        }
        setDraft(toDraft(fitToTarget(rows)));
        setFromMine(true);
      })
      .catch(() => setError("A Mine não conseguiu montar o plano agora. Tente de novo ou use o plano rápido."))
      .finally(() => setGenerating(false));
  }

  /** Adiciona uma tarefa escrita à mão ao rascunho, sem chamar a Mine. */
  function addManual() {
    const title = manualTitle.trim();
    const subjectId = manualSubject || chosen[0]?.id || data.subjects[0]?.id;
    if (!title || !subjectId) return;
    setDraft((current) =>
      [
        ...current,
        {
          id: uid("draft"),
          userId: user.id,
          subjectId,
          title,
          note: "",
          dueAt: addDays(Math.min(Math.max(manualDay, 1), days)),
          done: false,
          createdAt: Date.now(),
        },
      ].sort((a, b) => a.dueAt - b.dueAt),
    );
    setManualTitle("");
    setFromMine(false);
  }

  const grouped: Array<[number, Task[]]> = [];
  for (const task of draft) {
    const group = grouped.find(([dueAt]) => dueAt === task.dueAt);
    if (group) group[1].push(task);
    else grouped.push([task.dueAt, [task]]);
  }
  grouped.sort((a, b) => a[0] - b[0]);
  const weekdayFormat = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
  const dayNumber = (dueAt: number) => Math.max(1, Math.round((dueAt - today()) / 86400000));

  return (
    <>
      <PageHeader
        eyebrow="Plano de estudos"
        title="Cronograma até a prova"
        subtitle="Escolha as matérias e o ritmo — a Mine distribui as revisões pelos dias que faltam."
      />
      <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <Reveal>
        <GlassCard className="self-start">
          <SectionTitle icon={CalendarPlus} title="Configurar" />
          {data.subjects.length ? (
            <div className="mt-5 space-y-5">
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-black text-white/62">Matérias</p>
                  <button
                    type="button"
                    onClick={() => setSelected(allSelected ? [] : data.subjects.map((item) => item.id))}
                    className="text-xs font-black uppercase tracking-[.14em] text-mint transition hover:text-white"
                  >
                    {allSelected ? "Limpar" : "Todas"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {data.subjects.map((subject) => {
                    const active = selected.includes(subject.id);
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelected((current) => (current.includes(subject.id) ? current.filter((id) => id !== subject.id) : [...current, subject.id]))}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-black transition-control duration-control ${
                          active ? "text-black shadow-glowSoft" : "bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white"
                        }`}
                        style={active ? { backgroundColor: subject.color } : undefined}
                      >
                        <motion.span
                          className="grid h-4 w-4 place-items-center rounded-full"
                          animate={{ backgroundColor: active ? "rgba(0,0,0,.5)" : subject.color }}
                          transition={spring.snappy}
                        >
                          {active ? <Check className="h-3 w-3 text-white" /> : null}
                        </motion.span>
                        {subject.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              {/*
                O teto era 60 dias, o que não cobre quem se prepara para ENEM ou
                vestibular com meses de antecedência (sugestão do brenasso).
                Agora vai até 365, e o número também pode ser digitado — arrastar
                um range de 365 posições até o dia exato é impraticável.
              */}
              <label className="block">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-black text-white/62">
                  Dias até a prova:
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={days}
                    onChange={(event) => setDays(Math.min(Math.max(Math.round(Number(event.target.value)) || 1, 1), 365))}
                    aria-label="Dias até a prova"
                    className="w-20 rounded-lg border border-white/12 bg-black/40 px-2 py-1 text-[13px] tabular text-mint outline-none transition focus:border-mint/60"
                  />
                  <span className="text-white/45">· prova em {shortDateWithYear(addDays(days))}</span>
                </span>
                <input
                  value={days}
                  min={1}
                  max={365}
                  onChange={(event) => setDays(Number(event.target.value))}
                  type="range"
                  aria-label="Ajustar dias até a prova"
                  className="mt-3 w-full accent-mint"
                />
              </label>
              <div>
                <p className="mb-2 text-sm font-black text-white/62">Ritmo</p>
                <div className="flex flex-wrap gap-2">
                  {(["leve", "normal", "intenso"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={pace === value}
                      onClick={() => setPace(value)}
                      className={`relative rounded-full px-4 py-2 text-[13px] font-black capitalize transition-colors duration-control ${
                        pace === value ? "text-black" : "bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white"
                      }`}
                    >
                      {pace === value ? (
                        <motion.span layoutId="plan-pace" className="absolute inset-0 rounded-full bg-mint shadow-glowSoft" transition={spring.snappy} />
                      ) : null}
                      <span className="relative">{value}</span>
                    </button>
                  ))}
                </div>
                {/* só entrada: com mode="wait" a dica antiga podia ficar presa na tela */}
                <motion.p
                  key={pace}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-2 text-[11px] font-bold text-white/40"
                >
                  {planPaceHint(pace, days, chosen.length)}
                </motion.p>
              </div>
              {error ? (
                <motion.p
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-roseGlow/25 bg-roseGlow/10 p-3 text-[13px] font-bold text-roseGlow"
                >
                  {error}
                </motion.p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <motion.button
                  type="button"
                  onClick={generateWithMine}
                  disabled={generating || !chosen.length}
                  whileTap={{ scale: 0.98 }}
                  transition={spring.snappy}
                  className="sheen group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-mint to-mintDeep px-5 py-3 font-black text-black shadow-glow transition-shadow duration-control hover:shadow-[0_0_58px_rgba(52,211,153,.45)] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
                >
                  {generating ? (
                    <Loader2 className="relative h-5 w-5 animate-spin" />
                  ) : (
                    <Sparkles className="relative h-5 w-5 transition-transform duration-control group-hover:rotate-12 group-hover:scale-110" />
                  )}
                  <span className="relative">{generating ? "A Mine está montando..." : "Gerar com a Mine"}</span>
                </motion.button>
                <motion.button
                  type="button"
                  onClick={generateQuick}
                  disabled={!chosen.length}
                  whileTap={{ scale: 0.98 }}
                  transition={spring.snappy}
                  className="group inline-flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.06] px-5 py-3 font-black text-white/80 transition-control duration-control hover:border-mint/40 hover:bg-mint/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Zap className="h-5 w-5 transition-transform duration-control group-hover:scale-110" />
                  Plano rápido
                </motion.button>
                <motion.button
                  type="button"
                  onClick={() => setManualOpen((value) => !value)}
                  aria-expanded={manualOpen}
                  whileTap={{ scale: 0.98 }}
                  transition={spring.snappy}
                  className="group inline-flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.06] px-5 py-3 font-black text-white/80 transition-control duration-control hover:border-mint/40 hover:bg-mint/10 hover:text-white"
                >
                  <Plus className={`h-5 w-5 transition-transform duration-control ${manualOpen ? "rotate-45" : "group-hover:scale-110"}`} />
                  Escrever eu mesmo
                </motion.button>
              </div>
              {manualOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-white/12 bg-white/[0.04] p-4"
                >
                  <p className="mb-3 text-sm font-black text-white/62">Adicionar tarefa ao cronograma</p>
                  <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                    <input
                      value={manualTitle}
                      onChange={(event) => setManualTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addManual();
                        }
                      }}
                      placeholder="Ex: Revisar termodinâmica"
                      aria-label="Título da tarefa"
                      className="h-12 w-full rounded-xl border border-white/12 bg-white/[0.06] px-4 text-white outline-none transition placeholder:text-white/35 focus:border-mint/60"
                    />
                    <div className="flex gap-2">
                      <select
                        value={manualSubject || chosen[0]?.id || ""}
                        onChange={(event) => setManualSubject(event.target.value)}
                        aria-label="Matéria da tarefa"
                        className="h-12 rounded-xl border border-white/12 bg-white/[0.06] px-3 text-[13px] font-bold text-white outline-none transition focus:border-mint/60"
                      >
                        {(chosen.length ? chosen : data.subjects).map((subject) => (
                          <option key={subject.id} value={subject.id} className="bg-[#0d0d11]">
                            {subject.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={days}
                        value={manualDay}
                        onChange={(event) => setManualDay(Math.min(Math.max(Math.round(Number(event.target.value)) || 1, 1), days))}
                        aria-label="Dia da tarefa"
                        title="Dia"
                        className="h-12 w-20 rounded-xl border border-white/12 bg-white/[0.06] px-3 text-[13px] tabular text-white outline-none transition focus:border-mint/60"
                      />
                      <motion.button
                        type="button"
                        onClick={addManual}
                        disabled={!manualTitle.trim()}
                        whileTap={{ scale: 0.94 }}
                        transition={spring.snappy}
                        aria-label="Adicionar tarefa"
                        className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-mint to-mintDeep text-black shadow-glowSoft transition disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                      >
                        <Plus className="h-5 w-5" />
                      </motion.button>
                    </div>
                  </div>
                  <p className="mt-2 text-[12px] font-bold text-white/35">Dia 1 é amanhã. As tarefas entram direto no cronograma ao lado.</p>
                </motion.div>
              ) : null}
              {!chosen.length && <p className="text-[13px] font-bold text-white/45">Escolha ao menos uma matéria para gerar o plano.</p>}
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState icon={BookOpen} title="Nenhuma matéria ainda" text="Crie suas matérias na tela inicial para montar um cronograma." />
            </div>
          )}
        </GlassCard>
        </Reveal>
        <Reveal delay={0.08} direction="left">
        <GlassCard>
          <SectionTitle
            icon={CalendarCheck}
            title="Seu cronograma"
            action={
              draft.length ? (
                <PrimaryButton
                  icon={CalendarCheck}
                  onClick={() => {
                    const planId = editingPlanId || uid("plan");
                    update((data) => ({ ...data, tasks: [...data.tasks, ...draft.map((task) => ({ ...task, id: uid("task"), planId }))] }));
                    setDraft([]);
                    setEditingPlanId(null);
                    notify("Plano adicionado à agenda.");
                    celebrate(window.innerWidth / 2, window.innerHeight * 0.35, { count: 70, spread: 1.6 });
                    mineSays("Plano no caderno! Já tá tudo na agenda.", "wow");
                    go("agenda");
                  }}
                >
                  Salvar na agenda
                </PrimaryButton>
              ) : null
            }
          />
          <AnimatePresence initial={false} mode="wait">
            {generating ? <PlanGenerationAnimation subjects={chosen} days={days} pace={pace} /> : null}
          </AnimatePresence>
          {!generating && draft.length ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold text-white/50">
              <span>{draft.length} tarefas</span>
              <span>{new Set(draft.map((task) => task.subjectId)).size} matérias</span>
              <span>até {shortDateWithYear(draft[draft.length - 1].dueAt)}</span>
              {fromMine && (
                <span className="inline-flex items-center gap-1.5 text-mint">
                  <Sparkles className="h-3.5 w-3.5" />
                  feito pela Mine
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  // Descartar a edição de um plano salvo devolve as tarefas à agenda.
                  if (editingPlanId) {
                    const planId = editingPlanId;
                    update((data) => ({ ...data, tasks: [...data.tasks, ...draft.map((task) => ({ ...task, id: uid("task"), planId }))] }));
                    setEditingPlanId(null);
                  }
                  setDraft([]);
                }}
                className="ml-auto font-black text-white/45 underline-offset-4 transition hover:text-red-200 hover:underline"
              >
                Descartar
              </button>
            </div>
          ) : null}
          <div className="mt-4 space-y-5">
            {!generating && grouped.map(([dueAt, tasks], groupIndex) => (
              <motion.div
                key={dueAt}
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(groupIndex * 0.05, 0.5), duration: 0.45, ease: ease.out }}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="rounded-full bg-mint/12 px-3 py-1 text-[11px] font-black uppercase tracking-[.14em] text-mint">Dia {dayNumber(dueAt)}</span>
                  <span className="text-[13px] font-bold text-white/45">
                    {weekdayFormat.format(new Date(dueAt))} · {shortDate(dueAt)} · {dateLabel(dueAt)}
                  </span>
                </div>
                {/* linha do tempo à esquerda: o cronograma lê como uma trilha */}
                <div className="relative ml-3 mt-2 space-y-2 border-l border-white/10 pl-4">
                  <span aria-hidden className="absolute -left-[5px] top-3 h-2.5 w-2.5 rounded-full bg-mint shadow-glowSoft" />
                  {tasks.map((task) => {
                    const subject = data.subjects.find((item) => item.id === task.subjectId);
                    return (
                      <motion.div
                        key={task.id}
                        layout
                        exit={{ opacity: 0, x: -20 }}
                        className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 transition-colors hover:border-white/20 hover:bg-white/[0.07]"
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: subject?.color || "#34D399" }} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-black leading-tight">{task.title}</p>
                          <p className="truncate text-[13px] text-white/45">
                            {subject?.name || "Matéria"}
                            {task.note ? ` · ${task.note}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDraft((current) => current.filter((item) => item.id !== task.id))}
                          aria-label={`Remover ${task.title}`}
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white/30 opacity-0 transition-control duration-control hover:bg-roseGlow/12 hover:text-roseGlow focus-visible:opacity-100 group-hover:opacity-100"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            ))}
            {!generating && !draft.length && savedPlan ? (
              <div className="rounded-2xl border border-mint/25 bg-mint/[0.06] p-4">
                <p className="font-black">Último plano salvo na agenda</p>
                <p className="mt-1 text-[13px] font-bold text-white/55">
                  {savedPlan.tasks.length} {savedPlan.tasks.length === 1 ? "tarefa" : "tarefas"} · {savedPlan.tasks.filter((task) => task.done).length} feitas · até{" "}
                  {shortDateWithYear(Math.max(...savedPlan.tasks.map((task) => task.dueAt)))}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={editSavedPlan}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2 text-[13px] font-black text-white/80 transition hover:border-mint/40 hover:text-white"
                  >
                    <Pencil className="h-4 w-4" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={removeSavedPlan}
                    onBlur={() => setConfirmRemove(false)}
                    className="inline-flex items-center gap-2 rounded-xl border border-roseGlow/30 bg-roseGlow/10 px-4 py-2 text-[13px] font-black text-roseGlow transition hover:bg-roseGlow/20"
                  >
                    <Trash2 className="h-4 w-4" /> {confirmRemove ? "Confirmar: tirar da agenda" : "Remover da agenda"}
                  </button>
                </div>
                <p className="mt-2 text-[12px] font-bold text-white/40">Editar ou remover mexe só nas tarefas ainda não feitas.</p>
              </div>
            ) : null}
            {!generating && !draft.length ? (
              <EmptyState
                icon={CalendarPlus}
                title={savedPlan ? "Montar outro plano" : "Sem cronograma ainda"}
                text="Escolha as matérias, ajuste os dias e peça para a Mine montar seu plano até a prova."
              />
            ) : null}
          </div>
        </GlassCard>
        </Reveal>
      </div>
    </>
  );
}

