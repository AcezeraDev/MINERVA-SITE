import React, { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Activity, ArrowRight, Award, BookOpen, Bot, Brain, CalendarPlus, CheckCircle2, ClipboardCheck, Flame, Gamepad2, Globe, GraduationCap, Info, Layers, Lightbulb, ListChecks, MessageCircle, Plus, Rocket, Scale, Search, Share2, Shield, Sparkles, Star, Target, Timer, Trash2, Trophy, Users, Wand2, XCircle, Zap, type LucideIcon } from "lucide-react";
import { Doodle, celebrateFrom, launchPlane, mineSays } from "../caderno";
import { MineFace } from "../caderno/MineFace";
import { AnimatedBar, CountUp, Reveal, Stagger, StaggerItem, Tilt3D, spring } from "../motion";
import { Avatar, BrandMark, EmptyState, GlassCard, HeroCard, HighlightTitle, Input, Metric, PageHeader, Pill, PrimaryButton, SecondaryButton, SectionTitle, activityAge, go, shortDate, uid, useMemoUserData, type AppData, type Modal, type SiteComment, type SiteSuggestion, type UpdateCategory, type User } from "../main";

function Stars({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={`${size} ${star <= value ? "fill-amber-300 text-amber-300" : "text-white/20"}`} />
      ))}
    </span>
  );
}

export function CommentsView({
  data,
  user,
  update,
  notify,
  setModal,
}: {
  data: ReturnType<typeof useMemoUserData>;
  user: User;
  update: (next: (draft: AppData) => AppData) => void;
  notify: (message: string) => void;
  setModal: (modal: Modal) => void;
}) {
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const comments = [...data.comments].sort((a, b) => b.createdAt - a.createdAt);
  const average = comments.length ? comments.reduce((sum, item) => sum + item.rating, 0) / comments.length : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({ star, count: comments.filter((item) => item.rating === star).length }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    update((draft) => ({
      ...draft,
      comments: [
        ...draft.comments,
        {
          id: uid("comment"),
          userId: user.id,
          name: user.settings.displayName || user.name,
          text: trimmed.slice(0, 500),
          rating,
          createdAt: Date.now(),
        },
      ],
    }));
    setText("");
    setRating(5);
    notify("Comentário enviado. Obrigado!");
    celebrateFrom(event.currentTarget as Element, { count: 30 });
    mineSays("Bilhete colado no mural!", "happy");
  }

  return (
    <>
      <PageHeader eyebrow="Comentários" title="O que estão achando" subtitle="A avaliação da comunidade sobre a Minerva — e o espaço para você deixar a sua." />
      <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <Reveal>
        <GlassCard className="self-start">
          <SectionTitle icon={MessageCircle} title="Deixe seu comentário" />
          <p className="mt-3 text-sm leading-relaxed text-white/52">Conte o que você achou da Minerva: o que gostou, o que usa mais e o que podemos melhorar.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <p className="mb-2 text-[13px] font-black text-white/60">Sua nota</p>
              <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <motion.button
                    key={star}
                    type="button"
                    aria-label={`Avaliar com ${star} ${star === 1 ? "estrela" : "estrelas"}`}
                    aria-pressed={rating === star}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHover(star)}
                    whileHover={{ scale: 1.18, rotate: -8 }}
                    whileTap={{ scale: 0.9 }}
                    transition={spring.snappy}
                    className="rounded-lg p-1"
                  >
                    <Star
                      className={`h-7 w-7 transition-colors duration-200 ${
                        star <= (hover || rating) ? "fill-amberGlow text-amberGlow drop-shadow-[0_0_8px_rgba(251,191,36,.5)]" : "text-white/20"
                      }`}
                    />
                  </motion.button>
                ))}
                <span className="ml-2 text-[13px] font-black tabular text-white/50">{hover || rating}/5</span>
              </div>
            </div>
            <label className="block">
              <span className="text-[13px] font-black text-white/60">Comentário</span>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value.slice(0, 500))}
                rows={4}
                placeholder="Ex: A Mine me ajudou muito a estudar para a prova de..."
                className="mt-2 w-full resize-none rounded-2xl border border-white/12 bg-black/30 p-4 outline-none transition-control duration-control placeholder:text-white/38 focus:border-mint/60 focus:bg-black/45 focus:shadow-glowSoft"
              />
              <span className={`mt-1 block text-right text-[11px] font-bold tabular ${text.length > 450 ? "text-amberGlow" : "text-white/35"}`}>{text.length}/500</span>
            </label>
            <PrimaryButton icon={MessageCircle}>Enviar comentário</PrimaryButton>
          </form>
        </GlassCard>
        </Reveal>
        <Reveal delay={0.08} direction="left">
        <GlassCard>
          <SectionTitle icon={Star} title={`Comentários (${comments.length})`} />
          {comments.length ? (
            <div className="mt-4 flex flex-col gap-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
              <div className="flex shrink-0 flex-col items-center gap-1 sm:w-28">
                <p className="font-display text-[2.6rem] font-black leading-none tabular text-amberGlow">
                  <CountUp value={average} decimals={1} />
                </p>
                <Stars value={Math.round(average)} />
                <p className="text-[11px] font-bold text-white/42">
                  {comments.length} {comments.length === 1 ? "avaliação" : "avaliações"}
                </p>
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                {distribution.map(({ star, count }, index) => (
                  <div key={star} className="flex items-center gap-2 text-[11px] font-bold text-white/45">
                    <span className="w-3 shrink-0 text-right tabular">{star}</span>
                    <Star className="h-3 w-3 shrink-0 fill-amberGlow text-amberGlow" />
                    <AnimatedBar
                      value={comments.length ? (count / comments.length) * 100 : 0}
                      className="min-w-0 flex-1"
                      height={7}
                      from="#FBBF24"
                      to="#FB7185"
                      delay={index * 0.06}
                    />
                    <span className="w-6 shrink-0 text-right tabular">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <Stagger className="caderno-wall mt-6" gap={0.05}>
            {comments.map((comment, index) => (
              <StaggerItem key={comment.id}>
              <article
                className="caderno-note-card group"
                style={{ "--note": ["var(--hl-yellow)", "var(--hl-mint)", "var(--hl-pink)", "var(--hl-lilac)"][index % 4], "--tilt": `${((index * 37) % 7) - 3}deg` } as React.CSSProperties}
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint/15 font-display font-black text-mint ring-1 ring-inset ring-mint/20">
                    {comment.name.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-black leading-tight">
                      {comment.name}
                      {comment.userId === user.id ? (
                        <span className="ml-2 rounded-full bg-mint/12 px-2 py-0.5 text-[10px] font-black uppercase text-mint">você</span>
                      ) : null}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] font-bold text-white/38">
                      <Stars value={comment.rating} size="h-3 w-3" />
                      <span>{shortDate(comment.createdAt)}</span>
                    </div>
                  </div>
                  {comment.userId === user.id ? (
                    <button
                      type="button"
                      onClick={() =>
                        setModal({
                          type: "confirm",
                          title: "Excluir seu comentário?",
                          body: "Ele será removido para todos os visitantes do site.",
                          onConfirm: () => {
                            update((draft) => ({ ...draft, comments: draft.comments.filter((item) => item.id !== comment.id) }));
                            notify("Comentário excluído.");
                          },
                        })
                      }
                      aria-label="Excluir seu comentário"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white/25 opacity-0 transition-control duration-control hover:bg-roseGlow/12 hover:text-roseGlow focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
                <p className="caderno-note-text mt-3 whitespace-pre-line">{comment.text}</p>
              </article>
              </StaggerItem>
            ))}
          </Stagger>
          {!comments.length ? (
            <EmptyState icon={MessageCircle} title="Nenhum comentário ainda" text="Seja a primeira pessoa a contar o que achou da Minerva." />
          ) : null}
        </GlassCard>
        </Reveal>
      </div>
    </>
  );
}

export const updateCategoryMeta: Record<UpdateCategory, { label: string; icon: LucideIcon }> = {
  novidade: { label: "Novidade", icon: Sparkles },
  melhoria: { label: "Melhoria", icon: Wand2 },
  correcao: { label: "Correção", icon: CheckCircle2 },
};

export const suggestionCategories: Array<{ id: SiteSuggestion["category"]; label: string; icon: LucideIcon }> = [
  { id: "ideia", label: "Ideia", icon: Sparkles },
  { id: "melhoria", label: "Melhoria", icon: Wand2 },
  { id: "erro", label: "Erro", icon: XCircle },
  { id: "conteudo", label: "Conteúdo", icon: BookOpen },
];

export function suggestionStatusLabel(status: SiteSuggestion["status"]) {
  if (status === "planejada") return "Planejada";
  if (status === "analisando") return "Em análise";
  if (status === "concluida") return "Concluída";
  if (status === "recusada") return "Não entrou";
  return "Recebida";
}

export const suggestionStatusOrder: SiteSuggestion["status"][] = ["nova", "analisando", "planejada", "concluida", "recusada"];

export function SuggestionsView({
  data,
  user,
  update,
  notify,
  setModal,
}: {
  data: ReturnType<typeof useMemoUserData>;
  user: User;
  update: (next: (draft: AppData) => AppData) => void;
  notify: (message: string) => void;
  setModal: (modal: Modal) => void;
}) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<SiteSuggestion["category"]>("ideia");
  const suggestions = [...data.suggestions].sort((a, b) => b.createdAt - a.createdAt);
  const mine = suggestions.filter((item) => item.userId === user.id).length;

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    update((draft) => ({
      ...draft,
      suggestions: [
        ...draft.suggestions,
        {
          id: uid("suggestion"),
          userId: user.id,
          name: user.settings.displayName || user.name,
          category,
          text: trimmed.slice(0, 700),
          status: "nova",
          createdAt: Date.now(),
        },
      ],
    }));
    setText("");
    setCategory("ideia");
    notify("Sugestão enviada. Obrigado por ajudar a melhorar a Minerva!");
    launchPlane(event.currentTarget as Element);
    mineSays("Ideia recebida! Vou carimbar quando sair do papel.", "wow");
  }

  return (
    <>
      <PageHeader eyebrow="Sugestões" title="Ajude a melhorar a Minerva" subtitle="Ideias, melhorias e erros percebidos — tudo com status acompanhável." />
      <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <Reveal>
        <GlassCard className="self-start">
          <SectionTitle icon={Sparkles} title="Enviar sugestão" />
          <p className="mt-3 text-sm leading-relaxed text-white/52">Conte uma melhoria, um erro percebido ou um recurso que deixaria a Minerva melhor para estudar.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <p className="mb-2 text-[13px] font-black text-white/60">Tipo</p>
              <div className="grid grid-cols-2 gap-2">
                {suggestionCategories.map((item) => {
                  const Icon = item.icon;
                  const active = category === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      aria-pressed={active}
                      whileTap={{ scale: 0.96 }}
                      transition={spring.snappy}
                      className={`relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border px-3 py-3 text-[13px] font-black transition-colors duration-control ${
                        active ? "border-mint text-black" : "border-white/12 bg-white/[0.05] text-white/65 hover:border-mint/40 hover:text-white"
                      }`}
                    >
                      {active ? (
                        <motion.span layoutId="suggestion-category" className="absolute inset-0 bg-mint" transition={spring.snappy} />
                      ) : null}
                      <Icon className="relative h-4 w-4" />
                      <span className="relative">{item.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
            <label className="block">
              <span className="text-[13px] font-black text-white/60">Sugestão</span>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value.slice(0, 700))}
                rows={4}
                placeholder="Ex: Seria bom ter um modo para comparar duas matérias..."
                className="mt-2 w-full resize-none rounded-2xl border border-white/12 bg-black/30 p-4 outline-none transition-control duration-control placeholder:text-white/38 focus:border-mint/60 focus:bg-black/45 focus:shadow-glowSoft"
              />
              <span className={`mt-1 block text-right text-[11px] font-bold tabular ${text.length > 630 ? "text-amberGlow" : "text-white/35"}`}>{text.length}/700</span>
            </label>
            <PrimaryButton icon={Sparkles}>Enviar sugestão</PrimaryButton>
          </form>
        </GlassCard>
        </Reveal>
        <Reveal delay={0.08} direction="left">
        <GlassCard>
          <SectionTitle
            icon={ListChecks}
            title={`Sugestões (${suggestions.length})`}
            hint={suggestions.length ? `${mine} ${mine === 1 ? "enviada por você" : "enviadas por você"}` : undefined}
          />
          <Stagger className="mt-4 space-y-3" gap={0.045}>
            {suggestions.map((suggestion) => {
              const categoryInfo = suggestionCategories.find((item) => item.id === suggestion.category) || suggestionCategories[0];
              return (
                <StaggerItem key={suggestion.id}>
                <article className="caderno-idea-card group">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint/15 font-display font-black text-mint ring-1 ring-inset ring-mint/20">
                      {suggestion.name.trim().charAt(0).toUpperCase() || "?"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-black">
                        {suggestion.name}
                        {suggestion.userId === user.id ? <span className="ml-2 rounded-full bg-mint/12 px-2 py-0.5 text-[10px] font-black uppercase text-mint">você</span> : null}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white/40">
                        <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-black uppercase text-white/55">{categoryInfo.label}</span>
                        <span className={`caderno-stamp-chip is-${suggestion.status}`}>{suggestionStatusLabel(suggestion.status)}</span>
                        <span>{shortDate(suggestion.createdAt)}</span>
                      </div>
                    </div>
                    {suggestion.userId === user.id ? (
                      <button
                        type="button"
                        onClick={() =>
                          setModal({
                            type: "confirm",
                            title: "Excluir sua sugestão?",
                            body: "Ela será removida do site para todos.",
                            onConfirm: () => {
                              update((draft) => ({ ...draft, suggestions: draft.suggestions.filter((item) => item.id !== suggestion.id) }));
                              notify("Sugestão excluída.");
                            },
                          })
                        }
                        aria-label="Excluir sua sugestão"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white/25 opacity-0 transition-control duration-control hover:bg-roseGlow/12 hover:text-roseGlow focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-3 whitespace-pre-line leading-7 text-white/75">{suggestion.text}</p>
                </article>
                </StaggerItem>
              );
            })}
          </Stagger>
          {!suggestions.length ? (
            <EmptyState icon={Sparkles} title="Nenhuma sugestão ainda" text="Seja a primeira pessoa a sugerir uma melhoria para a Minerva." />
          ) : null}
        </GlassCard>
        </Reveal>
      </div>
    </>
  );
}
const teamMembers = ["Samuel", "Gabriel Batochi", "Gabriel dos Santos", "Lucas", "Jonathan"];

function TeamAvatar({ name, highlight }: { name: string; highlight?: boolean }) {
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl font-display text-lg font-black ${highlight ? "bg-mint text-black shadow-glow" : "bg-white/[0.08] text-white"}`}>
      {initial}
    </span>
  );
}

function TeamChip({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={spring.snappy}
      className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.05] py-1.5 pl-1.5 pr-4 transition-colors hover:border-mint/30 hover:bg-white/[0.08]"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.08] font-display text-sm font-black text-white">{initial}</span>
      <span className="text-[13px] font-bold text-white/80">{name}</span>
    </motion.div>
  );
}

export function AboutView() {
  const features = [
    [Bot, "Mine, sua tutora de IA", "Explica qualquer assunto, resolve passo a passo, corrige você e entende até quem escreve com pressa."],
    [ClipboardCheck, "Modo prova", "Simulados de múltipla escolha gerados na hora pela IA, com correção e explicação a cada questão."],
    [Brain, "Mapa mental", "A Mine resume a matéria em um mapa visual de tópicos e subtópicos em segundos."],
    [BookOpen, "Matérias e conteúdos", "Reúna PDFs, links, imagens e anotações organizados por matéria."],
    [CalendarPlus, "Cronograma até a prova", "Monte um plano de revisão por matéria e envie direto para a sua agenda."],
    [Activity, "Progresso", "Acompanhe quanto você já estudou em cada matéria, sem se perder."],
    [Layers, "Flashcards inteligentes", "A Mine cria cartões dos seus conteúdos e agenda revisões espaçadas para você memorizar de verdade."],
    [Search, "Busca global", "Ache qualquer matéria, conteúdo, anotação ou tarefa em um só lugar."],
  ] as const;
  return (
    <>
      <PageHeader eyebrow="Sobre" title="Minerva" subtitle="O que a plataforma faz e quem está por trás dela." />
      <Reveal>
        <HeroCard>
          <div className="flex flex-col gap-7 md:flex-row md:items-center">
            <div className="relative shrink-0 [perspective:800px]">
              {/* A Mine se apresenta: olha para o cursor, e rabiscos se desenham em volta. */}
              <motion.div
                className="caderno-about-mine grid h-36 w-36 place-items-center rounded-[2.2rem] p-3"
                whileHover={{ rotate: -6, scale: 1.05 }}
                transition={spring.soft}
              >
                <MineFace track />
              </motion.div>
              <Doodle kind="sparkle" className="absolute -right-5 -top-4 h-9 w-9" delay={500} />
              <Doodle kind="heart" className="absolute -bottom-3 -left-4 h-8 w-8 !text-margin" delay={900} />
              <Doodle kind="arrow" className="absolute -right-10 bottom-2 hidden h-10 w-10 md:block" delay={1300} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[2rem] font-black leading-tight md:text-5xl">
                <HighlightTitle text="Tudo o que você precisa para aprender, em um só lugar." />
              </h2>
              <p className="mt-4 max-w-3xl leading-relaxed text-white/58">
                A Minerva junta seus conteúdos, tarefas e provas com a Mine — uma tutora de IA que explica, faz simulados e estuda junto com você.
              </p>
            </div>
          </div>
        </HeroCard>
      </Reveal>

      <Stagger className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" gap={0.055}>
        {features.map(([Icon, title, text]) => (
          <StaggerItem key={title} className="h-full">
            <Tilt3D max={6} lift={8} className="h-full">
              <div className="glass depth-panel group relative h-full overflow-hidden rounded-lg p-5 transition-colors duration-control hover:border-mint/25 md:p-6">
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-mint/20 opacity-0 blur-3xl transition-opacity duration-surface group-hover:opacity-100"
                />
                <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-mint/12 text-mint ring-1 ring-inset ring-mint/20 transition-transform duration-control group-hover:scale-105">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="relative mt-5 font-display text-xl font-black leading-tight">{title}</h3>
                <p className="relative mt-2 text-[14px] leading-relaxed text-white/54">{text}</p>
              </div>
            </Tilt3D>
          </StaggerItem>
        ))}
      </Stagger>

      <div className="mt-5">
        <Reveal delay={0.06}>
          <GlassCard>
            <SectionTitle icon={Users} title="Equipe do projeto" hint="quem desenvolveu a Minerva" />
            <div className="mt-5 flex items-center gap-4 rounded-2xl border border-mint/30 bg-mint/[0.08] p-4">
              <TeamAvatar name="Davi" highlight />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-xl font-black">Davi</span>
                  <span className="rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-black text-black">DEV</span>
                </div>
                <p className="text-[13px] text-white/55">Criador do app e do site</p>
              </div>
            </div>
            <p className="mt-5 text-[10px] font-black uppercase tracking-[.24em] text-white/32">Colaboradores</p>
            <Stagger className="mt-3 flex flex-wrap gap-2.5" gap={0.05}>
              {teamMembers.map((member) => (
                <StaggerItem key={member}>
                  <TeamChip name={member} />
                </StaggerItem>
              ))}
            </Stagger>
            <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5 text-[13px] font-bold text-white/68">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.07] text-mint">
                <GraduationCap className="h-5 w-5" />
              </span>
              Turma do 3º ano — Desenvolvimento de Sistemas
            </div>
          </GlassCard>
        </Reveal>
      </div>
    </>
  );
}

