// Aba Foco (#/foco), tirada do main.tsx em 03/12/2026 e carregada sob demanda.
import { Activity, BookOpen, CalendarCheck, Coffee, Pause, Play, RefreshCw, RotateCcw, SkipForward, Sparkles, Timer } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { CountUp, Reveal, Stagger, StaggerItem, ease, spring, useSoftMotion } from "../motion";
import { PencilTimer } from "../caderno/PencilTimer";
import { SonsAmbiente } from "../foco/SonsAmbiente";
import { celebrateFrom, floatXp, mineSays } from "../caderno";
import { focusRemainingOf, readFocusState, writeFocusState } from "../foco/focus-store";
import { setTaskDone } from "../../shared/agenda.mjs";
import { streakDays, xpPerAction } from "../../shared/xp.mjs";
import { useEffect, useRef, useState } from "react";
import { GlassCard, PageHeader, Pill, PrimaryButton, SecondaryButton, SectionTitle, Stepper, TaskRow, go, shortDate, today, uid, useMemoUserData, type AppData, type User } from "../main";

const focusTips = [
  "Deixe o celular em outro cômodo ou fora do alcance. Só de estar visível, ele já rouba sua atenção.",
  "Antes de iniciar, escolha UMA tarefa para a sessão. Foco é dizer não para todo o resto.",
  "Beba água na pausa e levante da cadeira. Seu cérebro aprende melhor com o corpo ativo.",
  "Anote as distrações que surgirem num papel e volte para elas só depois da sessão.",
  "Estudar com sono não rende: se estiver exausto, uma pausa longa vale mais que um ciclo forçado.",
  "Revisar o que estudou logo após a sessão dobra a retenção. Use os flashcards da Mine.",
  "Sessões curtas e constantes vencem maratonas raras. A sequência de dias importa mais que a duração.",
  "Explique o que acabou de estudar em voz alta, como se ensinasse alguém. É o teste mais honesto.",
  "Fones com ruído branco ou instrumental ajudam a manter o ritmo em ambientes barulhentos.",
  "Termine a sessão anotando onde parou. Começar a próxima fica muito mais fácil.",
];


export default function FocusView({
  data,
  user,
  update,
  notify,
}: {
  data: ReturnType<typeof useMemoUserData>;
  user: User;
  update: (next: (draft: AppData) => AppData) => void;
  notify: (message: string) => void;
}) {
  const subjects = data.subjects;
  const reducedFocusMotion = useSoftMotion();
  // A sessão fica guardada no aparelho: trocar de página, recarregar ou ir
  // ver a Agenda não zera mais o cronômetro (relatório de QA de 16/11). O
  // tempo conta pelo horário de término, então também segue certo com a aba
  // em segundo plano.
  const [saved] = useState(() => readFocusState(user.id));
  const [focusMin, setFocusMin] = useState(() => saved?.focusMin ?? Math.min(Math.max(user.settings.focusMinutes || 25, 1), 240));
  const [breakMin, setBreakMin] = useState(() => saved?.breakMin ?? 5);
  const [phase, setPhase] = useState<"focus" | "break">(() => saved?.phase ?? "focus");
  const [longBreak, setLongBreak] = useState(() => saved?.longBreak ?? false);
  const [remaining, setRemaining] = useState(() => (saved ? focusRemainingOf(saved) : focusMin * 60));
  const [running, setRunning] = useState(() => Boolean(saved?.running));
  const [cycles, setCycles] = useState(() => saved?.cycles ?? 0);
  const [subjectId, setSubjectId] = useState<string | undefined>(() => (saved?.subjectId && subjects.some((item) => item.id === saved.subjectId) ? saved.subjectId : subjects[0]?.id));
  const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * focusTips.length));
  const timerRef = useRef<HTMLDivElement | null>(null);
  const endsAtRef = useRef<number | null>(saved?.running && saved.endsAt ? saved.endsAt : null);

  useEffect(() => {
    if (running && endsAtRef.current === null) endsAtRef.current = Date.now() + remaining * 1000;
    if (!running) endsAtRef.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  useEffect(() => {
    if (!running || remaining <= 0) return;
    const timer = setTimeout(() => {
      const endsAt = endsAtRef.current;
      setRemaining((value) => (endsAt ? Math.max(0, Math.round((endsAt - Date.now()) / 1000)) : value - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [running, remaining]);

  useEffect(() => {
    writeFocusState(user.id, {
      phase,
      longBreak,
      cycles,
      focusMin,
      breakMin,
      subjectId,
      running,
      endsAt: running ? endsAtRef.current ?? Date.now() + remaining * 1000 : undefined,
      remaining,
    });
  }, [user.id, phase, longBreak, cycles, focusMin, breakMin, subjectId, running, remaining]);

  useEffect(() => {
    if (!running || remaining > 0) return;
    setRunning(false);
    if (user.settings.focusVibrate !== false && "vibrate" in navigator) navigator.vibrate?.(450);
    if (phase === "focus") {
      const nextCycles = cycles + 1;
      setCycles(nextCycles);
      if (subjectId) {
        update((draft) => ({
          ...draft,
          sessions: [...draft.sessions, { id: uid("session"), userId: user.id, subjectId, title: `Sessão de foco (${focusMin} min)`, kind: "Foco", createdAt: Date.now() }],
        }));
      }
      const isLong = nextCycles % 4 === 0;
      // Fim de sessão: confete saindo do lápis, +25 XP e a Mine comemorando.
      celebrateFrom(timerRef.current, { count: 60, spread: 1.4 });
      floatXp(`+${xpPerAction.focus} XP`, timerRef.current);
      mineSays(isLong ? "4 ciclos! Hora da pausa longa!" : "Sessão concluída! Respira um pouco.", "wow");
      setLongBreak(isLong);
      notify(isLong ? "4 ciclos completos! Você merece uma pausa longa." : "Sessão de foco concluída! Hora da pausa.");
      setPhase("break");
      setRemaining(breakMin * (isLong ? 3 : 1) * 60);
    } else {
      setLongBreak(false);
      setPhase("focus");
      setRemaining(focusMin * 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, running]);

  // Mostra o tempo restante no título da aba enquanto o cronômetro roda.
  useEffect(() => {
    if (!running) return;
    const m = String(Math.floor(remaining / 60)).padStart(2, "0");
    const s = String(remaining % 60).padStart(2, "0");
    document.title = `${m}:${s} · ${phase === "focus" ? "Foco" : "Pausa"} — Minerva`;
    return () => {
      document.title = "Minerva";
    };
  }, [running, remaining, phase]);

  // Mantém a tela ligada durante o foco (se ativado nos Ajustes).
  useEffect(() => {
    if (!running || user.settings.keepScreenOnFocus === false) return;
    let sentinel: { release?: () => Promise<void> } | null = null;
    const navAny = navigator as unknown as { wakeLock?: { request: (type: string) => Promise<{ release?: () => Promise<void> }> } };
    navAny.wakeLock?.request("screen").then((value) => { sentinel = value; }).catch(() => {});
    return () => { sentinel?.release?.().catch(() => {}); };
  }, [running, user.settings.keepScreenOnFocus]);

  const total = phase === "focus" ? focusMin * 60 : breakMin * (longBreak ? 3 : 1) * 60;
  const fraction = total > 0 ? remaining / total : 0;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  function persistFocusMinutes(value: number) {
    update((draft) => ({
      ...draft,
      users: draft.users.map((item) => (item.id === user.id ? { ...item, settings: { ...item.settings, focusMinutes: value } } : item)),
    }));
  }
  function changeFocus(delta: number) {
    setFocusExact(focusMin + delta);
  }
  function changeBreak(delta: number) {
    setBreakExact(breakMin + delta);
  }
  // Usadas tanto pelos botões +/- quanto pelo campo digitável do Stepper.
  // O teto subiu de 120 para 240 min: quem estuda em blocos longos pedia isso.
  function setFocusExact(raw: number) {
    const value = Math.min(Math.max(Math.round(raw), 1), 240);
    setFocusMin(value);
    if (!running && phase === "focus") setRemaining(value * 60);
    persistFocusMinutes(value);
  }
  function setBreakExact(raw: number) {
    const value = Math.min(Math.max(Math.round(raw), 1), 90);
    setBreakMin(value);
    if (!running && phase === "break") setRemaining(value * (longBreak ? 3 : 1) * 60);
  }
  function applyPreset(focusValue: number, breakValue: number) {
    setFocusMin(focusValue);
    setBreakMin(breakValue);
    if (!running) {
      setRemaining(phase === "focus" ? focusValue * 60 : breakValue * (longBreak ? 3 : 1) * 60);
    }
    persistFocusMinutes(focusValue);
  }
  function reset() {
    setRunning(false);
    setRemaining(phase === "focus" ? focusMin * 60 : breakMin * (longBreak ? 3 : 1) * 60);
  }
  function skip() {
    setRunning(false);
    if (phase === "focus") {
      setPhase("break");
      setLongBreak(false);
      setRemaining(breakMin * 60);
    } else {
      setLongBreak(false);
      setPhase("focus");
      setRemaining(focusMin * 60);
    }
  }

  const focusSessions = data.sessions.filter((item) => item.kind === "Foco");
  const sessionMinutes = (title: string) => Number(title.match(/\((\d+) min\)/)?.[1] || 0);
  const todaySessions = focusSessions.filter((item) => item.createdAt >= today());
  const weekSessions = focusSessions.filter((item) => item.createdAt >= today() - 6 * 86400000);
  const todayMinutes = todaySessions.reduce((sum, item) => sum + sessionMinutes(item.title), 0);
  const recentSessions = focusSessions.slice(-4).reverse();
  const focusTasks = data.tasks
    .filter((task) => !task.done && task.dueAt <= today())
    .sort((a, b) => a.dueAt - b.dueAt || a.createdAt - b.createdAt)
    .slice(0, 6);
  const presets = [
    ["Pomodoro", 25, 5],
    ["Sprint", 15, 3],
    ["Estudo longo", 50, 10],
  ] as const;
  const cycleDots = longBreak && cycles > 0 && cycles % 4 === 0 ? 4 : cycles % 4;

  return (
    <>
      <PageHeader
        eyebrow="Sessão de foco"
        title="Foco"
        subtitle={running ? (phase === "focus" ? "Sessão rodando. Sem abas abertas, sem celular." : "Pausa em andamento. Levante e beba água.") : "Escolha a duração, a matéria e comece um ciclo."}
      />
      <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <div className="grid content-start gap-5">
          <Reveal>
            <GlassCard className={running ? "!border-mint/25" : ""}>
              <div className="flex flex-col items-center gap-6 py-2">
                <Pill icon={phase === "focus" ? Timer : Coffee} tone={phase === "focus" ? "mint" : "cyan"}>
                  {phase === "focus" ? "Concentre-se nos estudos" : longBreak ? "Pausa longa merecida" : "Hora da pausa"}
                </Pill>

                <div ref={timerRef} className="w-full max-w-[36rem]">
                  <PencilTimer
                    fraction={fraction}
                    running={running}
                    phase={phase}
                    reduced={reducedFocusMotion}
                    label={`${phase === "focus" ? "Foco" : "Pausa"}: faltam ${minutes} minutos e ${seconds} segundos`}
                  />
                  <div className="mt-2 text-center">
                    <p className="caderno-timer-digits tabular" aria-live="off">
                      {String(minutes).padStart(2, "0")}
                      <span className={running ? "caderno-colon is-ticking" : "caderno-colon"}>:</span>
                      {String(seconds).padStart(2, "0")}
                    </p>
                    <p className="caderno-note mt-1 !text-[1.35rem]">
                      {phase === "focus" ? (running ? "escrevendo…" : "lápis apontado") : longBreak ? "pausa longa merecida" : "hora do café"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2" aria-label={`${cycleDots} de 4 ciclos até a pausa longa`}>
                    {[0, 1, 2, 3].map((dot) => (
                      <motion.span
                        key={dot}
                        className="h-2.5 w-2.5 rounded-full"
                        animate={{
                          backgroundColor: dot < cycleDots ? "#34D399" : "rgba(255,255,255,.15)",
                          scale: dot < cycleDots ? 1.15 : 1,
                        }}
                        transition={spring.snappy}
                      />
                    ))}
                  </div>
                  <p className="text-[13px] font-bold text-white/52">
                    {cycles} {cycles === 1 ? "ciclo concluído" : "ciclos concluídos"} · pausa longa a cada 4
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <SecondaryButton icon={RotateCcw} onClick={reset}>
                    Reiniciar
                  </SecondaryButton>
                  <PrimaryButton icon={running ? Pause : Play} onClick={() => setRunning((value) => !value)}>
                    {running ? "Pausar" : "Iniciar"}
                  </PrimaryButton>
                  <SecondaryButton icon={SkipForward} onClick={skip}>
                    Pular
                  </SecondaryButton>
                </div>
              </div>
            </GlassCard>
          </Reveal>

          <Reveal delay={0.08}>
            <GlassCard>
              <SectionTitle
                icon={CalendarCheck}
                title="Para fazer nesta sessão"
                action={
                  <button type="button" onClick={() => go("agenda")} className="text-[13px] font-black text-mint transition hover:text-white">
                    Ver agenda
                  </button>
                }
              />
              <Stagger className="mt-4 space-y-2.5" gap={0.045}>
                {focusTasks.map((task) => (
                  <StaggerItem key={task.id}>
                    <TaskRow
                      task={task}
                      subject={subjects.find((subject) => subject.id === task.subjectId)}
                      toggle={() =>
                        update((draft) => ({
                          ...draft,
                          tasks: setTaskDone(draft.tasks, task.id, undefined),
                        }))
                      }
                    />
                  </StaggerItem>
                ))}
              </Stagger>
              {!focusTasks.length ? (
                <p className="mt-4 text-sm text-white/48">Nada pendente para hoje. Escolha uma matéria e estude no seu ritmo.</p>
              ) : null}
            </GlassCard>
          </Reveal>
        </div>
        <div className="grid content-start gap-5">
          <Reveal delay={0.06} direction="left">
            <GlassCard>
              <SectionTitle icon={Timer} title="Durações" />
              <div className="mt-4 flex flex-wrap gap-2">
                {presets.map(([label, focusValue, breakValue]) => {
                  const active = focusMin === focusValue && breakMin === breakValue;
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyPreset(focusValue, breakValue)}
                      className={`relative rounded-full px-4 py-2 text-[13px] font-black transition-colors duration-control ${
                        active ? "text-black" : "bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white"
                      }`}
                    >
                      {active ? (
                        <motion.span layoutId="focus-preset" className="absolute inset-0 rounded-full bg-mint shadow-glowSoft" transition={spring.snappy} />
                      ) : null}
                      <span className="relative">
                        {label} · {focusValue}/{breakValue}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 space-y-3">
                <Stepper
                  label="Tempo de estudo"
                  value={`${focusMin} min`}
                  onMinus={() => changeFocus(-5)}
                  onPlus={() => changeFocus(5)}
                  edit={{ value: focusMin, min: 1, max: 240, unit: "min", onChange: setFocusExact }}
                />
                <Stepper
                  label="Tempo de descanso"
                  value={`${breakMin} min`}
                  onMinus={() => changeBreak(-1)}
                  onPlus={() => changeBreak(1)}
                  edit={{ value: breakMin, min: 1, max: 90, unit: "min", onChange: setBreakExact }}
                />
              </div>
            </GlassCard>
          </Reveal>
          <Reveal delay={0.1} direction="left">
            <GlassCard>
              <SectionTitle icon={BookOpen} title="Contar foco para" hint="a sessão vira registro no Progresso" />
              <div className="mt-4 flex flex-wrap gap-2">
                {subjects.length ? (
                  subjects.map((subject) => {
                    const active = subjectId === subject.id;
                    return (
                      <button
                        key={subject.id}
                        onClick={() => setSubjectId(subject.id)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-black transition-colors duration-control ${
                          active ? "text-black shadow-glowSoft" : "bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white"
                        }`}
                        style={active ? { backgroundColor: subject.color } : undefined}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ background: active ? "rgba(0,0,0,.55)" : subject.color }} />
                        {subject.name}
                      </button>
                    );
                  })
                ) : (
                  <p className="text-sm text-white/50">Crie uma matéria para registrar suas sessões de foco no Progresso.</p>
                )}
              </div>
            </GlassCard>
          </Reveal>

          <Reveal delay={0.14} direction="left">
            <GlassCard>
              <SectionTitle icon={Activity} title="Seu foco" />
              <Stagger className="mt-4 grid grid-cols-2 gap-2.5 text-center" gap={0.06}>
                {[
                  { value: todaySessions.length, label: todayMinutes ? `hoje · ${todayMinutes} min` : "sessões hoje", accent: "#34D399" },
                  { value: weekSessions.length, label: "na semana", accent: "#38BDF8" },
                  { value: focusSessions.length, label: "no total", accent: "#A78BFA" },
                  { value: streakDays(data.sessions), label: "dias seguidos", accent: "#FBBF24" },
                ].map((entry) => (
                  <StaggerItem key={entry.label}>
                    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-4 transition-colors hover:border-white/20">
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full opacity-0 blur-2xl transition-opacity duration-surface group-hover:opacity-60"
                        style={{ background: entry.accent }}
                      />
                      <p className="relative font-display text-[1.75rem] font-black leading-none tabular" style={{ color: entry.accent }}>
                        <CountUp value={entry.value} />
                      </p>
                      <p className="relative mt-1.5 text-[11px] font-bold text-white/48">{entry.label}</p>
                    </div>
                  </StaggerItem>
                ))}
              </Stagger>
              {recentSessions.length ? (
                <div className="mt-4 space-y-2">
                  {recentSessions.map((session) => {
                    const subject = subjects.find((item) => item.id === session.subjectId);
                    return (
                      <div key={session.id} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-2.5 text-[13px]">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: subject?.color || "#34D399" }} />
                        <span className="min-w-0 truncate font-bold text-white/70">{session.title}</span>
                        <span className="ml-auto shrink-0 text-[11px] font-bold text-white/38">
                          {subject?.name ? `${subject.name} · ` : ""}
                          {shortDate(session.createdAt)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </GlassCard>
          </Reveal>

          <Reveal delay={0.14} direction="left">
            <GlassCard>
              <SonsAmbiente />
            </GlassCard>
          </Reveal>

          <Reveal delay={0.18} direction="left">
            <GlassCard className="relative overflow-hidden">
              <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violetGlow/15 blur-[70px]" />
              <SectionTitle
                icon={Sparkles}
                title="Dica de foco"
                action={
                  <button
                    type="button"
                    onClick={() => setTipIndex((value) => (value + 1) % focusTips.length)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-black text-mint transition hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Outra
                  </button>
                }
              />
              <AnimatePresence mode="wait">
                <motion.p
                  key={tipIndex}
                  initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={{ duration: 0.35, ease: ease.out }}
                  className="relative mt-4 leading-7 text-white/70"
                >
                  {focusTips[tipIndex]}
                </motion.p>
              </AnimatePresence>
            </GlassCard>
          </Reveal>
        </div>
      </div>
    </>
  );
}
