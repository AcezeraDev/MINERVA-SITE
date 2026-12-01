import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Bot, CalendarCheck, ExternalLink, FileText, Globe, Landmark, Layers, Link as LinkIcon, Loader2, Plus, Search, Sparkles, Telescope, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { searchConversations } from "../../shared/chat-search.mjs";
import { Reveal, Stagger, StaggerItem, ease, spring } from "../motion";
import { EmptyState, GlassCard, InkMark, PageHeader, Pill, PrimaryButton, SectionTitle, apiJson, dateLabel, go, iconMap, materialTypeLabel, normalizeText, shortDate, uid, useMemoUserData, type AppData, type LibraryResult, type Material, type ResearchResult, type User } from "../main";

export function SearchView({
  data,
  user,
  query,
  setQuery,
  update,
  notify,
}: {
  data: ReturnType<typeof useMemoUserData>;
  user: User;
  query: string;
  setQuery: (value: string) => void;
  update: (next: (draft: AppData) => AppData) => void;
  notify: (message: string) => void;
}) {
  const [libraryResults, setLibraryResults] = useState<LibraryResult[]>([]);
  const [researchResults, setResearchResults] = useState<ResearchResult[]>([]);
  const [externalLoading, setExternalLoading] = useState(false);
  const [externalSearched, setExternalSearched] = useState(false);
  const [externalError, setExternalError] = useState("");
  const [targetSubjectId, setTargetSubjectId] = useState(data.subjects[0]?.id || "");
  const externalRequestRef = useRef(0);
  const needle = normalizeText(query);
  const subjectName = (id: string) => data.subjects.find((subject) => subject.id === id)?.name || "Sem matéria";
  const subjects = needle ? data.subjects.filter((item) => normalizeText(item.name).includes(needle)) : data.subjects;
  const materials = needle
    ? data.materials.filter((item) => normalizeText(`${item.title} ${item.detail} ${item.content || ""}`).includes(needle))
    : data.materials;
  const tasks = needle ? data.tasks.filter((item) => normalizeText(`${item.title} ${item.note}`).includes(needle)) : [];
  const total = subjects.length + materials.length + tasks.length;

  useEffect(() => {
    if (data.subjects.some((subject) => subject.id === targetSubjectId)) return;
    setTargetSubjectId(data.subjects[0]?.id || "");
  }, [data.subjects, targetSubjectId]);

  useEffect(() => {
    externalRequestRef.current += 1;
    setExternalLoading(false);
    setExternalSearched(false);
    setExternalError("");
    setLibraryResults([]);
    setResearchResults([]);
  }, [query]);

  const searchExternalSources = async () => {
    const term = query.trim();
    if (term.length < 2) {
      notify("Digite pelo menos 2 caracteres para buscar fontes.");
      return;
    }
    const requestId = ++externalRequestRef.current;
    setExternalLoading(true);
    setExternalSearched(false);
    setExternalError("");
    const [library, research] = await Promise.allSettled([
      apiJson<{ results: LibraryResult[] }>(`/api/library?q=${encodeURIComponent(term)}&limit=6`),
      apiJson<{ results: ResearchResult[] }>(`/api/research?q=${encodeURIComponent(term)}&limit=6`),
    ]);
    if (requestId !== externalRequestRef.current) return;
    setLibraryResults(library.status === "fulfilled" ? library.value.results : []);
    setResearchResults(research.status === "fulfilled" ? research.value.results : []);
    const failures = [library, research].filter((result) => result.status === "rejected");
    if (failures.length === 2) {
      const reason = library.status === "rejected" && library.reason instanceof Error ? library.reason.message : "As fontes estão indisponíveis agora.";
      setExternalError(reason);
    } else if (failures.length === 1) {
      setExternalError("Uma das fontes não respondeu, mas os resultados disponíveis foram mantidos.");
    }
    setExternalSearched(true);
    setExternalLoading(false);
  };

  const saveSource = (source: LibraryResult | ResearchResult) => {
    if (!targetSubjectId) {
      notify("Crie uma matéria antes de salvar uma fonte.");
      return;
    }
    if (data.materials.some((material) => material.type === "link" && material.content?.includes(source.sourceUrl))) {
      notify("Esta fonte já está salva nos seus conteúdos.");
      return;
    }
    const isBook = source.source === "Open Library";
    const details = isBook
      ? ["Livro", source.authors.join(", "), source.year].filter(Boolean).join(" · ")
      : ["Publicação", source.authors.join(", "), source.year].filter(Boolean).join(" · ");
    const metadata = isBook
      ? [
          `Fonte: ${source.source}`,
          `Título: ${source.title}`,
          source.authors.length ? `Autores: ${source.authors.join(", ")}` : "",
          source.year ? `Ano: ${source.year}` : "",
          source.isbn ? `ISBN: ${source.isbn}` : "",
          `Link: ${source.sourceUrl}`,
        ]
      : [
          `Fonte: ${source.source}`,
          `Título: ${source.title}`,
          source.authors.length ? `Autores: ${source.authors.join(", ")}` : "",
          source.container ? `Publicado em: ${source.container}` : "",
          source.year ? `Ano: ${source.year}` : "",
          source.doi ? `DOI: ${source.doi}` : "",
          `Link: ${source.sourceUrl}`,
        ];
    const material: Material = {
      id: uid("material"),
      userId: user.id,
      subjectId: targetSubjectId,
      title: source.title.slice(0, 120),
      type: "link",
      detail: details.slice(0, 240),
      content: metadata.filter(Boolean).join("\n").slice(0, 2_000),
      folder: isBook ? "Biblioteca" : "Pesquisa",
      studied: false,
      favorite: false,
      createdAt: Date.now(),
    };
    update((draft) => ({ ...draft, materials: [...draft.materials, material] }));
    notify(`${isBook ? "Livro" : "Publicação"} salvo em ${subjectName(targetSubjectId)}.`);
  };

  return (
    <>
      <PageHeader eyebrow="Busca global" title="Buscar tudo" subtitle="Encontre o que você salvou e descubra livros e pesquisas em fontes públicas confiáveis." />
      <Reveal>
        <GlassCard>
          <div className="group relative">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-white/35 transition-colors group-focus-within:text-mint" />
            <input
              value={query}
              autoFocus
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar matéria, conteúdo, anotação ou tarefa..."
              aria-label="Buscar em tudo"
              className="h-16 w-full rounded-2xl border border-white/12 bg-black/30 pl-14 pr-14 text-lg outline-none transition-control duration-control placeholder:text-white/40 focus:border-mint/60 focus:bg-black/45 focus:shadow-glowSoft"
            />
            <AnimatePresence>
              {query ? (
                <motion.button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpar busca"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={spring.snappy}
                  className="absolute right-4 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              ) : null}
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {needle ? (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 overflow-hidden text-[13px] font-bold text-white/48"
              >
                <span className="tabular text-mint">{total}</span> {total === 1 ? "resultado" : "resultados"} — a busca procura também dentro do texto dos
                conteúdos.
              </motion.p>
            ) : null}
          </AnimatePresence>
          <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-black text-white/78">Estante de fontes</p>
              <p className="mt-0.5 text-xs text-white/42">Open Library + Crossref · a busca externa só acontece ao clicar</p>
            </div>
            <PrimaryButton icon={externalLoading ? Loader2 : Globe} onClick={searchExternalSources} disabled={externalLoading || query.trim().length < 2}>
              {externalLoading ? "Consultando..." : "Buscar fontes"}
            </PrimaryButton>
          </div>
        </GlassCard>
      </Reveal>

      {needle && !total ? (
        <div className="mt-5">
          <EmptyState icon={Search} title="Nada encontrado" text={`Nenhum resultado para "${query}". Tente outra palavra ou verifique a grafia.`} />
        </div>
      ) : null}

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Reveal delay={0.05}>
          <GlassCard className="h-full">
            <SectionTitle icon={BookOpen} title={`Matérias (${subjects.length})`} />
            <Stagger className="mt-4 space-y-2.5" gap={0.04}>
              {subjects.map((subject) => (
                <StaggerItem key={subject.id}>
                  <motion.button
                    onClick={() => go("subject", subject.id)}
                    whileHover={{ x: 4 }}
                    transition={spring.snappy}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-left transition-colors hover:border-mint/35 hover:bg-white/[0.07]"
                  >
                    <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: subject.color }} />
                    <span className="min-w-0 flex-1 truncate font-black"><InkMark text={subject.name} query={query} /></span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-white/25 transition group-hover:translate-x-0.5 group-hover:text-mint" />
                  </motion.button>
                </StaggerItem>
              ))}
            </Stagger>
            {!subjects.length ? <p className="mt-4 text-sm text-white/45">Nenhuma matéria encontrada.</p> : null}
          </GlassCard>
        </Reveal>

        <div className="grid content-start gap-5">
          <Reveal delay={0.09} direction="left">
            <GlassCard>
              <SectionTitle icon={FileText} title={`Conteúdos (${materials.length})`} />
              <Stagger className="mt-4 space-y-2.5" gap={0.035}>
                {materials.map((material) => (
                  <StaggerItem key={material.id}>
                    <motion.button
                      onClick={() => go("subject", material.subjectId)}
                      whileHover={{ x: 4 }}
                      transition={spring.snappy}
                      className="w-full rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-left transition-colors hover:border-mint/35 hover:bg-white/[0.07]"
                    >
                      <p className="truncate font-black leading-tight"><InkMark text={material.title} query={query} /></p>
                      <p className="mt-0.5 truncate text-[13px] text-white/45">
                        {subjectName(material.subjectId)}
                        {material.detail ? ` · ${material.detail}` : ""}
                      </p>
                    </motion.button>
                  </StaggerItem>
                ))}
              </Stagger>
              {!materials.length ? <p className="mt-4 text-sm text-white/45">Nenhum conteúdo encontrado.</p> : null}
            </GlassCard>
          </Reveal>

          {needle && tasks.length ? (
            <Reveal delay={0.13} direction="left">
              <GlassCard>
                <SectionTitle icon={CalendarCheck} title={`Tarefas (${tasks.length})`} />
                <Stagger className="mt-4 space-y-2.5" gap={0.035}>
                  {tasks.map((task) => (
                    <StaggerItem key={task.id}>
                      <motion.button
                        onClick={() => go("agenda")}
                        whileHover={{ x: 4 }}
                        transition={spring.snappy}
                        className="w-full rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-left transition-colors hover:border-mint/35 hover:bg-white/[0.07]"
                      >
                        <p className={`truncate font-black leading-tight ${task.done ? "text-white/38 line-through" : ""}`}><InkMark text={task.title} query={query} /></p>
                        <p className="mt-0.5 truncate text-[13px] text-white/45">
                          {subjectName(task.subjectId)} · {dateLabel(task.dueAt)}
                        </p>
                      </motion.button>
                    </StaggerItem>
                  ))}
                </Stagger>
              </GlassCard>
            </Reveal>
          ) : null}
        </div>
      </div>

      <AnimatePresence>
        {(externalLoading || externalSearched) ? (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.4, ease: ease.out }}
            className="mt-5"
          >
            <GlassCard>
              <SectionTitle
                icon={Landmark}
                title="Fontes para estudar"
                hint="resultados públicos; confira a obra original antes de citar"
                action={
                  data.subjects.length ? (
                    <label className="flex items-center gap-2 text-xs font-bold text-white/45">
                      Salvar em
                      <select
                        value={targetSubjectId}
                        onChange={(event) => setTargetSubjectId(event.target.value)}
                        className="h-10 max-w-[13rem] rounded-xl border border-white/12 bg-black/35 px-3 text-sm font-black text-white outline-none transition focus:border-mint/60"
                      >
                        {data.subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                      </select>
                    </label>
                  ) : <span className="text-xs font-bold text-amberGlow">Crie uma matéria para salvar fontes</span>
                }
              />

              {externalLoading ? (
                <div className="grid min-h-40 place-items-center text-center">
                  <div>
                    <Loader2 className="mx-auto h-7 w-7 animate-spin text-mint" />
                    <p className="mt-3 text-sm font-bold text-white/50">Procurando livros e publicações...</p>
                  </div>
                </div>
              ) : (
                <>
                  {externalError ? <p className="mt-4 rounded-xl border border-amberGlow/20 bg-amberGlow/[0.07] px-4 py-3 text-sm text-amberGlow/90">{externalError}</p> : null}
                  <div className="mt-5 grid gap-5 xl:grid-cols-2">
                    <section>
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h3 className="flex items-center gap-2 font-display text-lg font-black"><BookOpen className="h-4 w-4 text-mint" /> Biblioteca</h3>
                        <span className="text-xs font-bold text-white/35">Open Library · {libraryResults.length}</span>
                      </div>
                      <Stagger className="space-y-2.5" gap={0.035}>
                        {libraryResults.map((book) => (
                          <StaggerItem key={book.id}>
                            <article className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3.5 transition-colors hover:border-mint/25 hover:bg-white/[0.055]">
                              {book.coverUrl ? (
                                <img src={book.coverUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-20 w-14 shrink-0 rounded-lg bg-white/5 object-cover" />
                              ) : (
                                <span className="grid h-20 w-14 shrink-0 place-items-center rounded-lg bg-mint/10 text-mint"><BookOpen className="h-5 w-5" /></span>
                              )}
                              <div className="min-w-0 flex-1">
                                <h4 className="line-clamp-2 font-black leading-snug">{book.title}</h4>
                                <p className="mt-1 line-clamp-1 text-xs text-white/45">{book.authors.join(", ") || "Autoria não informada"}{book.year ? ` · ${book.year}` : ""}</p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                  <button type="button" onClick={() => saveSource(book)} disabled={!targetSubjectId} className="rounded-lg bg-mint px-2.5 py-1.5 text-xs font-black text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40">Salvar</button>
                                  <a href={book.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white/[0.07] px-2.5 py-1.5 text-xs font-black text-white/65 transition hover:text-white"><LinkIcon className="h-3 w-3" /> Abrir fonte</a>
                                </div>
                              </div>
                            </article>
                          </StaggerItem>
                        ))}
                      </Stagger>
                      {!libraryResults.length ? <p className="rounded-2xl border border-dashed border-white/10 p-5 text-center text-sm text-white/38">Nenhum livro encontrado para esta busca.</p> : null}
                    </section>

                    <section>
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h3 className="flex items-center gap-2 font-display text-lg font-black"><FileText className="h-4 w-4 text-cyanGlow" /> Pesquisa acadêmica</h3>
                        <span className="text-xs font-bold text-white/35">Crossref · {researchResults.length}</span>
                      </div>
                      <Stagger className="space-y-2.5" gap={0.035}>
                        {researchResults.map((work) => (
                          <StaggerItem key={work.id}>
                            <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-3.5 transition-colors hover:border-cyanGlow/25 hover:bg-white/[0.055]">
                              <h4 className="line-clamp-2 font-black leading-snug">{work.title}</h4>
                              <p className="mt-1 line-clamp-1 text-xs text-white/45">{work.authors.join(", ") || "Autoria não informada"}{work.year ? ` · ${work.year}` : ""}</p>
                              {work.container ? <p className="mt-1 line-clamp-1 text-xs font-bold text-cyanGlow/70">{work.container}</p> : null}
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button type="button" onClick={() => saveSource(work)} disabled={!targetSubjectId} className="rounded-lg bg-mint px-2.5 py-1.5 text-xs font-black text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40">Salvar</button>
                                <a href={work.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white/[0.07] px-2.5 py-1.5 text-xs font-black text-white/65 transition hover:text-white"><LinkIcon className="h-3 w-3" /> {work.doi ? "Abrir DOI" : "Ver no Crossref"}</a>
                              </div>
                            </article>
                          </StaggerItem>
                        ))}
                      </Stagger>
                      {!researchResults.length ? <p className="rounded-2xl border border-dashed border-white/10 p-5 text-center text-sm text-white/38">Nenhuma publicação encontrada para esta busca.</p> : null}
                    </section>
                  </div>
                </>
              )}
            </GlassCard>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </>
  );
}

