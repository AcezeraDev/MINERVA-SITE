import React, { useEffect, useMemo, useState } from "react";
import { Bot, CalendarClock, Check, ClipboardList, ExternalLink, MonitorPlay, Pencil, Swords, Target } from "lucide-react";
import { PageHeader, go, type User } from "../main";
import { deixarPreset } from "../chat/presets";
import { AREAS_TRILHA, PROVAS, chaveTema, diasAte, progressoTrilha, sugestoesDaSemana } from "../../shared/trilha.mjs";
import "./trilha.css";

/**
 * Trilha ENEM & Provão Paulista (#/trilha): contagem regressiva das provas do
 * ano e o checklist dos temas que mais caem, por área. Marcar o tema mostra o
 * quanto já foi estudado; tocar no tema abre a Mine, vídeos, atividade ou
 * duelo daquele assunto.
 *
 * As datas são estimativas pelo padrão dos anos anteriores: o aluno corrige
 * com a data do edital e ela fica guardada no aparelho.
 */

type Guardado = { feitos: string[]; datas: Record<string, string> };

function ler(userId: string): Guardado {
  try {
    const bruto = JSON.parse(localStorage.getItem(`minerva:trilha:${userId}`) || "{}");
    return { feitos: Array.isArray(bruto.feitos) ? bruto.feitos : [], datas: bruto.datas && typeof bruto.datas === "object" ? bruto.datas : {} };
  } catch {
    return { feitos: [], datas: {} };
  }
}

export function TrilhaView({ user, askMine }: { user: User; askMine: (text: string) => void }) {
  const [guardado, setGuardado] = useState<Guardado>(() => ler(user.id));
  const [editando, setEditando] = useState<string | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(`minerva:trilha:${user.id}`, JSON.stringify(guardado));
    } catch {
      /* sem armazenamento */
    }
  }, [guardado, user.id]);

  const progresso = useMemo(() => progressoTrilha(guardado.feitos), [guardado.feitos]);
  const sugestoes = useMemo(() => sugestoesDaSemana(guardado.feitos), [guardado.feitos]);
  const provas = useMemo(
    () =>
      PROVAS.map((p) => {
        const data = guardado.datas[p.id] || p.data;
        return { ...p, data, dias: diasAte(data), editada: Boolean(guardado.datas[p.id]) };
      }).sort((a, b) => (a.dias < 0 ? 1e9 : a.dias) - (b.dias < 0 ? 1e9 : b.dias)),
    [guardado.datas],
  );
  const proxima = provas.find((p) => p.dias >= 0);
  // O título fala do ENEM (a meta de todo mundo); as outras datas ficam nos cartões.
  const enem = provas.find((p) => p.id === "enem" && p.dias >= 0);

  const alternar = (chave: string) =>
    setGuardado((atual) => ({ ...atual, feitos: atual.feitos.includes(chave) ? atual.feitos.filter((item) => item !== chave) : [...atual.feitos, chave] }));

  const acoes = (tema: string, area: string) => [
    { id: "mine", nome: "Explicar com a Mine", icone: Bot, fazer: () => askMine(`Me explica ${tema} do jeito que cai no ENEM (${area}), com um exemplo de questão e o que mais confunde.`) },
    {
      id: "videos",
      nome: "Videoaulas",
      icone: MonitorPlay,
      fazer: () => {
        deixarPreset("videos", { tema });
        go("videos");
      },
    },
    {
      id: "atividade",
      nome: "Atividade",
      icone: ClipboardList,
      fazer: () => {
        deixarPreset("atividades", { assunto: tema });
        go("atividades");
      },
    },
    {
      id: "duelo",
      nome: "Duelo",
      icone: Swords,
      fazer: () => {
        deixarPreset("duelo", { tema });
        go("duelo");
      },
    },
  ];

  return (
    <div className="tri-page">
      <PageHeader
        eyebrow="Trilha ENEM & Provão"
        title={enem ? `Faltam ${enem.dias} dias para o ENEM` : "Sua trilha até as provas"}
        subtitle={`${enem && !enem.editada ? "Pela data estimada; confirme no edital. " : ""}Contagem regressiva das provas e os temas que mais caem. Marque o que já estudou e toque num tema para estudar com a Mine.`}
      />

      <section className="tri-provas" aria-label="Contagem regressiva">
        {provas.map((p) => (
          <article key={p.id} className={`tri-prova ${p.dias < 0 ? "is-passou" : ""} ${p.id === proxima?.id ? "is-proxima" : ""}`}>
            <p className="tri-prova-nome">{p.nome}</p>
            <p className="tri-prova-detalhe">{p.detalhe}</p>
            <p className="tri-dias">
              {p.dias < 0 ? (
                "já passou"
              ) : p.dias === 0 ? (
                "é hoje!"
              ) : (
                <>
                  <b>{p.dias}</b> {p.dias === 1 ? "dia" : "dias"}
                </>
              )}
            </p>
            {editando === p.id ? (
              <input
                type="date"
                className="tri-data-campo"
                defaultValue={p.data}
                autoFocus
                aria-label={`Data de ${p.nome}`}
                onBlur={(e) => {
                  const valor = e.target.value;
                  setGuardado((atual) => ({ ...atual, datas: valor ? { ...atual.datas, [p.id]: valor } : Object.fromEntries(Object.entries(atual.datas).filter(([k]) => k !== p.id)) }));
                  setEditando(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  if (e.key === "Escape") setEditando(null);
                }}
              />
            ) : (
              <button type="button" className="tri-data" onClick={() => setEditando(p.id)} title="Corrigir com a data do edital">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                {new Date(`${p.data}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
                <small>{p.editada ? "sua data" : "estimativa"}</small>
                <Pencil className="h-3 w-3" aria-hidden />
              </button>
            )}
            {p.site ? (
              <a className="tri-site" href={p.site} target="_blank" rel="noreferrer">
                site oficial <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            ) : null}
          </article>
        ))}
      </section>
      <p className="tri-aviso">As datas começam como estimativa pelo calendário dos anos anteriores. Toque na data para trocar pela do edital oficial.</p>

      <div className="tri-grade">
        <section className="tri-cartao tri-resumo" aria-label="Seu progresso">
          <div className="tri-anel" style={{ "--p": progresso.percentual / 100 } as React.CSSProperties}>
            <span>
              <b>{progresso.percentual}%</b>
              <small>dos temas</small>
            </span>
          </div>
          <ul className="tri-barras">
            {AREAS_TRILHA.map((area) => {
              const a = progresso.areas.find((item) => item.id === area.id)!;
              return (
                <li key={area.id}>
                  <span>{area.nome}</span>
                  <span className="tri-barra" aria-hidden>
                    <i style={{ width: `${a.percentual}%`, background: area.cor }} />
                  </span>
                  <b>
                    {a.ok}/{a.total}
                  </b>
                </li>
              );
            })}
          </ul>
          {sugestoes.length ? (
            <div className="tri-semana">
              <p>
                <Target className="inline h-4 w-4" aria-hidden /> Para esta semana
              </p>
              <ul>
                {sugestoes.map((s) => (
                  <li key={`${s.area}-${s.tema}`}>
                    <button type="button" onClick={() => setAberto(chaveTema(s.area, s.tema))}>
                      {s.tema} <small>{s.nome}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="tri-semana">Todos os temas marcados. Hora de simulado! </p>
          )}
          <button type="button" className="tri-btn" onClick={() => go("provas")}>
            <Target className="h-4 w-4" /> Fazer um simulado ENEM
          </button>
        </section>

        <div className="tri-areas">
          {AREAS_TRILHA.map((area) => (
            <section key={area.id} className="tri-cartao tri-area" style={{ "--cor": area.cor } as React.CSSProperties} aria-label={area.nome}>
              <h2>{area.nome}</h2>
              <ul>
                {area.temas.map((tema) => {
                  const chave = chaveTema(area.id, tema);
                  const feito = guardado.feitos.includes(chave);
                  const estaAberto = aberto === chave;
                  return (
                    <li key={chave} className={feito ? "is-feito" : ""}>
                      <div className="tri-tema">
                        <button type="button" className="tri-check" role="checkbox" aria-checked={feito} aria-label={`Já estudei ${tema}`} onClick={() => alternar(chave)}>
                          {feito ? <Check className="h-3.5 w-3.5" /> : null}
                        </button>
                        <button type="button" className="tri-tema-nome" aria-expanded={estaAberto} onClick={() => setAberto(estaAberto ? null : chave)}>
                          {tema}
                        </button>
                      </div>
                      {estaAberto ? (
                        <div className="tri-acoes">
                          {acoes(tema, area.nome).map((acao) => {
                            const Icone = acao.icone;
                            return (
                              <button key={acao.id} type="button" onClick={acao.fazer}>
                                <Icone className="h-4 w-4" aria-hidden /> {acao.nome}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export default TrilhaView;
