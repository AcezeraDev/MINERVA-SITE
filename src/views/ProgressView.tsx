import React from "react";
import { Activity, ArrowRight, Award, CheckCircle2, Flame, Lock, Share2, Sparkles, Star, Target, Timer, TrendingUp, Trophy, Zap } from "lucide-react";
import { levelTitles, xpActions } from "../../shared/xp.mjs";
import { InkCheck } from "../caderno";
import { ActivityChart, ConsistencyHeatmap, dailySeries, focusMinutes, humanMinutes, MasteryBars, SessionMix, type MasteryRow } from "../insights";
import { AnimatedBar, CountUp, ProgressRing, Reveal, Stagger, StaggerItem, useSoftMotion } from "../motion";
import { InkBarChart, LevelStamp, StickerBook } from "../caderno/Progress";
import { EmptyState, GlassCard, HeroCard, Metric, PageHeader, Pill, PrimaryButton, SectionTitle, achievementIcons, gamificationOf, go, percent, shortDate, today, useMemoUserData, weeklyBars, type User } from "../main";

function WeeklyStudyReport({ data, dailyGoal }: { data: ReturnType<typeof useMemoUserData>; dailyGoal: number }) {
  const start = today() - 6 * 86400000;
  const previousStart = today() - 13 * 86400000;
  const weekSessions = data.sessions.filter((item) => item.createdAt >= start);
  const previousSessions = data.sessions.filter((item) => item.createdAt >= previousStart && item.createdAt < start);
  const weekFocus = focusMinutes(weekSessions);
  const previousFocus = focusMinutes(previousSessions);
  const focusDelta = weekFocus - previousFocus;
  const activeDays = new Set(weekSessions.map((item) => new Date(item.createdAt).toDateString())).size;
  const completedTasks = data.tasks.filter((item) => item.doneAt && item.doneAt >= start).length;
  const studiedMaterials = data.materials.filter((item) => item.studiedAt && item.studiedAt >= start).length;
  const answered = weekSessions.reduce((sum, item) => sum + (item.questionsAnswered || 0), 0);
  const correct = weekSessions.reduce((sum, item) => sum + (item.correctAnswers || 0), 0);
  const accuracy = answered ? percent(correct, answered) : undefined;
  const target = Math.max(1, dailyGoal * 7);

  const subjectActivity = data.subjects
    .map((subject) => {
      const sessions = weekSessions.filter((item) => item.subjectId === subject.id).length;
      const studied = data.materials.filter((item) => item.subjectId === subject.id && item.studiedAt && item.studiedAt >= start).length;
      const open = data.tasks.filter((item) => item.subjectId === subject.id && !item.done).length;
      const overdue = data.tasks.filter((item) => item.subjectId === subject.id && !item.done && item.dueAt < today()).length;
      const reviews = data.flashcards.filter((item) => item.subjectId === subject.id && item.dueAt <= Date.now()).length;
      return { subject, score: sessions * 2 + studied, sessions, studied, open, overdue, reviews, attention: overdue * 20 + reviews * 3 + open };
    });
  const strongest = subjectActivity.slice().sort((a, b) => b.score - a.score)[0];
  const attention = subjectActivity.filter((item) => item.attention > 0).sort((a, b) => b.attention - a.attention)[0];
  const rangeLabel = `${shortDate(start)} — ${shortDate(today())}`;

  return (
    <Reveal delay={0.04}>
      <section className="overflow-hidden rounded-[1.2rem] border border-white/[0.08] bg-[rgb(var(--sheet))]">
        <header className="flex flex-col gap-3 border-b border-white/[0.08] px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-5">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.18em] text-mint"><TrendingUp className="h-3.5 w-3.5" /> Relatório da semana</p>
            <h2 className="mt-1.5 font-display text-2xl font-black tracking-[-.035em]">Seu estudo virou decisões para a próxima semana.</h2>
          </div>
          <span className="shrink-0 text-[11px] font-bold tabular text-white/34">{rangeLabel}</span>
        </header>

        <div className="grid lg:grid-cols-[1.1fr_.9fr]">
          <div className="border-b border-white/[0.07] p-5 sm:p-6 lg:border-b-0 lg:border-r">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.15em] text-white/34">Tempo de foco</p>
                <p className="mt-2 font-display text-4xl font-black tabular tracking-[-.05em]">{humanMinutes(weekFocus)}</p>
                <p className={`mt-1 text-xs font-black ${focusDelta > 0 ? "text-mint" : focusDelta < 0 ? "text-amberGlow" : "text-white/38"}`}>
                  {focusDelta > 0 ? `+${humanMinutes(focusDelta)} vs. semana anterior` : focusDelta < 0 ? `${humanMinutes(Math.abs(focusDelta))} a menos que a anterior` : "Mesmo ritmo da semana anterior"}
                </p>
              </div>
              <ProgressRing value={percent(weekFocus, target)} size={104} stroke={8} label={<span className="text-lg font-black tabular">{percent(weekFocus, target)}%</span>} sublabel="da meta" />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-4">
              {[
                [activeDays, "dias ativos"],
                [completedTasks, "tarefas feitas"],
                [studiedMaterials, "conteúdos"],
                [accuracy === undefined ? "—" : `${accuracy}%`, "acerto"],
              ].map(([value, label]) => (
                <div key={String(label)} className="bg-[rgb(var(--panel))] p-3.5">
                  <p className="font-display text-xl font-black tabular">{value}</p>
                  <p className="mt-1 text-[9px] font-black uppercase tracking-[.11em] text-white/30">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid content-start gap-2 p-5 sm:p-6">
            <p className="mb-1 text-[10px] font-black uppercase tracking-[.16em] text-white/34">Leitura da Mine</p>
            {strongest && strongest.score > 0 ? (
              <button type="button" onClick={() => go("subject", strongest.subject.id)} className="group flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-left transition hover:border-mint/25 hover:bg-mint/[0.055]">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint/10 text-mint"><TrendingUp className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[10px] font-black uppercase tracking-[.12em] text-mint">Mais avançou</span><span className="mt-1 block text-sm font-black text-white/75">{strongest.subject.name}</span><span className="mt-0.5 block text-[11px] text-white/35">{strongest.sessions} sessões · {strongest.studied} conteúdos estudados</span></span>
                <ArrowRight className="mt-2 h-4 w-4 text-white/20 group-hover:text-mint" />
              </button>
            ) : (
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-xs leading-relaxed text-white/38">Faça uma sessão ou marque um conteúdo para o relatório identificar seu avanço.</div>
            )}

            {attention ? (
              <button type="button" onClick={() => go("subject", attention.subject.id)} className="group flex items-start gap-3 rounded-xl border border-amberGlow/15 bg-amberGlow/[0.035] p-3.5 text-left transition hover:border-amberGlow/30 hover:bg-amberGlow/[0.065]">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amberGlow/10 text-amberGlow"><Target className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[10px] font-black uppercase tracking-[.12em] text-amberGlow">Pede atenção</span><span className="mt-1 block text-sm font-black text-white/75">{attention.subject.name}</span><span className="mt-0.5 block text-[11px] text-white/35">{[
                  attention.overdue ? `${attention.overdue} ${attention.overdue === 1 ? "tarefa atrasada" : "tarefas atrasadas"}` : "",
                  attention.reviews ? `${attention.reviews} ${attention.reviews === 1 ? "revisão" : "revisões"}` : "",
                  attention.open ? `${attention.open} ${attention.open === 1 ? "tarefa aberta" : "tarefas abertas"}` : "",
                ].filter(Boolean).join(" · ")}</span></span>
                <ArrowRight className="mt-2 h-4 w-4 text-white/20 group-hover:text-amberGlow" />
              </button>
            ) : null}

            <button type="button" onClick={() => go("foco")} className="mt-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-mint px-4 text-sm font-black text-black shadow-glowSoft transition hover:-translate-y-0.5 hover:shadow-glow"><Timer className="h-4 w-4" /> Começar próxima sessão</button>
          </div>
        </div>
      </section>
    </Reveal>
  );
}

export function ProgressView({ data, user }: { data: ReturnType<typeof useMemoUserData>; user: User }) {
  const gam = gamificationOf(data);
  const reducedProgress = useSoftMotion();
  const missing = gam.levelNeed - gam.levelXp;
  return (
    <>
      <PageHeader
        eyebrow="Progresso e conquistas"
        title={`Nível ${gam.level}`}
        subtitle={`${gam.title} · faltam ${missing} XP para o próximo nível.`}
        action={<PrimaryButton icon={Share2} onClick={() => window.dispatchEvent(new Event("minerva:conquista"))}>Minha carteirinha</PrimaryButton>}
      />
      <div className="grid gap-5">
        <Reveal>
          <HeroCard>
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <Pill icon={Award}>{gam.title}</Pill>
                {/* o nível é identidade, não magnitude — contar até ele confunde */}
                <h2 className="mt-5 font-display text-[3.25rem] font-black leading-none tabular md:text-6xl">Nível {gam.level}</h2>
                <p className="mt-3 text-white/55">
                  <span className="tabular font-black text-white/80">{gam.xp}</span> XP no total · faltam{" "}
                  <span className="tabular font-black text-mint">{missing}</span> XP para o nível {gam.level + 1}
                </p>
                <AnimatedBar value={percent(gam.levelXp, gam.levelNeed)} className="mt-4 max-w-md" height={12} />
              </div>
              <div className="shrink-0 self-center lg:self-auto">
                <LevelStamp level={gam.level} title={gam.title} reduced={reducedProgress} />
                <p className="caderno-hand mt-1 text-center text-lg">
                  <CountUp value={gam.levelXp} />/{gam.levelNeed} XP no nível
                </p>
              </div>
            </div>
          </HeroCard>
        </Reveal>

        <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" gap={0.07}>
          <StaggerItem>
            <Metric icon={Zap} value={gam.xp} label="XP total" accent="#34D399" />
          </StaggerItem>
          <StaggerItem>
            <Metric icon={Award} value={`${gam.unlocked.length}/${gam.achievements.length}`} label="conquistas" accent="#FBBF24" />
          </StaggerItem>
          <StaggerItem>
            <Metric icon={Flame} value={gam.stats.streakDays} label="dias seguidos" accent="#FB7185" />
          </StaggerItem>
          <StaggerItem>
            <Metric icon={Timer} value={gam.stats.focus} label="sessões de foco" accent="#38BDF8" />
          </StaggerItem>
        </Stagger>

        <WeeklyStudyReport data={data} dailyGoal={user.settings.dailyGoal} />

        <div className="grid gap-5 xl:grid-cols-2">
          <Reveal delay={0.06}>
            <GlassCard className="h-full">
              <SectionTitle icon={Activity} title="Atividade semanal" hint={`meta diária: ${user.settings.dailyGoal} min`} />
              <InkBarChart bars={weeklyBars(data.sessions)} reduced={reducedProgress} />
            </GlassCard>
          </Reveal>

          <Reveal delay={0.1}>
            <GlassCard className="h-full">
              <SectionTitle icon={Star} title="Recompensas por nível" />
              <Stagger className="mt-4 grid gap-2.5" gap={0.045}>
                {levelTitles.map((item) => {
                  const done = gam.level >= item.level;
                  return (
                    <StaggerItem key={item.level}>
                      <div
                        className={`flex items-center gap-3 rounded-2xl border p-3.5 transition-colors ${
                          done ? "border-mint/25 bg-mint/[0.07]" : "border-white/10 bg-white/[0.03]"
                        }`}
                      >
                        <span
                          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-lg font-black tabular ${
                            done ? "bg-mint text-black shadow-glowSoft" : "bg-white/10 text-white/40"
                          }`}
                        >
                          {item.level}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={`truncate font-black leading-tight ${done ? "" : "text-white/55"}`}>{item.title}</p>
                          <p className="text-[11px] font-bold text-white/38">{done ? "Título desbloqueado" : `Alcance o nível ${item.level}`}</p>
                        </div>
                        {done ? <InkCheck checked /> : <Lock className="h-5 w-5 shrink-0 text-white/25" />}
                      </div>
                    </StaggerItem>
                  );
                })}
              </Stagger>
            </GlassCard>
          </Reveal>
        </div>

        <Reveal delay={0.06}>
          <GlassCard>
            <SectionTitle icon={Trophy} title={`Conquistas (${gam.unlocked.length}/${gam.achievements.length})`} hint="cada uma dá XP extra" />
            <StickerBook items={gam.achievements} reduced={reducedProgress} />
          </GlassCard>
        </Reveal>

        <Reveal delay={0.06}>
          <GlassCard>
            <SectionTitle icon={Zap} title="Como ganhar XP" />
            <Stagger className="mt-4 grid gap-2 md:grid-cols-2" gap={0.035}>
              {xpActions.map(([label, value]) => (
                <StaggerItem key={label}>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 transition-colors hover:border-mint/25 hover:bg-mint/[0.05]">
                    <p className="min-w-0 truncate font-bold text-white/70">{label}</p>
                    <span className="shrink-0 rounded-full bg-mint/12 px-2.5 py-1 text-[11px] font-black text-mint">+{value} XP</span>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </GlassCard>
        </Reveal>
      </div>
    </>
  );
}

