import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpenCheck, Check, ClipboardList, Copy, Eye, EyeOff, GraduationCap, Loader2, LogOut, NotebookPen, Plus, Target, Trash2, Users, X } from "lucide-react";
import { PageHeader, go, type User, type useMemoUserData } from "../main";
import { mineHeaders } from "../mineAuth";
import { deixarPreset } from "../chat/presets";
import { mineSays } from "../caderno";
import { juntarCadernos, type ErroCaderno } from "../../shared/provas.mjs";
import { dificuldadesDoCaderno, type MissaoVista, type TipoMissao, type TurmaResumo, type TurmaVista } from "../../shared/turmas.mjs";
import "./turmas.css";

/**
 * Turmas / Modo Professor (#/turmas, dez/2026).
 *
 * O professor cria a turma e passa o código de 6 letras; os alunos entram com
 * ele. O professor posta missões da semana, listas de exercícios e temas de
 * redação e vê quantos concluíram, mais um mapa de calor dos assuntos que mais
 * geram erro, montado só com o que cada aluno escolheu compartilhar (contagem
 * de erros por assunto do caderno de erros). Conversas com a Mine e notas
 * individuais nunca saem da conta do aluno.
 */

const TIPOS: Array<{ id: TipoMissao; nome: string; icone: typeof Target }> = [
  { id: "missao", nome: "Missão da semana", icone: Target },
  { id: "lista", nome: "Lista de exercícios", icone: ClipboardList },
  { id: "redacao", nome: "Tema de redação", icone: NotebookPen },
];

async function api<T>(corpo: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/turmas", { method: "POST", headers: mineHeaders(), body: JSON.stringify(corpo) });
  const dados = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(dados.error || "Não deu certo agora. Tente de novo.");
  return dados as T;
}

function meuCaderno(user: User): ErroCaderno[] {
  let local: ErroCaderno[] = [];
  try {
    local = JSON.parse(localStorage.getItem(`minerva:provas:${user.id}`) || "{}")?.caderno || [];
  } catch {
    local = [];
  }
  return juntarCadernos(local, (user.settings.provas?.caderno || []) as ErroCaderno[]);
}

export function TurmasView({ user, codigoRota }: { data: ReturnType<typeof useMemoUserData>; user: User; codigoRota?: string }) {
  const [lista, setLista] = useState<TurmaResumo[] | null>(null);
  const [turma, setTurma] = useState<TurmaVista | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [nomeNova, setNomeNova] = useState("");
  const [codigoEntrar, setCodigoEntrar] = useState("");

  const carregarLista = useCallback(async () => {
    try {
      const { turmas } = await api<{ turmas: TurmaResumo[] }>({ acao: "minhas" });
      setLista(turmas);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não consegui carregar suas turmas.");
      setLista([]);
    }
  }, []);

  const abrir = useCallback(async (codigo: string) => {
    setCarregando(true);
    setErro("");
    try {
      const { turma: vista } = await api<{ turma: TurmaVista }>({ acao: "ver", codigo });
      setTurma(vista);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não consegui abrir a turma.");
      setTurma(null);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarLista();
  }, [carregarLista]);
  useEffect(() => {
    if (codigoRota && /^[A-Z0-9]{6}$/i.test(codigoRota)) void abrir(codigoRota.toUpperCase());
    else setTurma(null);
  }, [codigoRota, abrir]);

  const executar = async (corpo: Record<string, unknown>, depois?: (vista: TurmaVista | null) => void) => {
    setCarregando(true);
    setErro("");
    try {
      const { turma: vista } = await api<{ turma: TurmaVista | null }>(corpo);
      setTurma(vista);
      depois?.(vista);
      void carregarLista();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu certo agora.");
    } finally {
      setCarregando(false);
    }
  };

  if (turma) {
    return (
      <div className="tur-page">
        <button type="button" className="tur-voltar" onClick={() => go("turmas")}>
          <ArrowLeft className="h-4 w-4" /> minhas turmas
        </button>
        {erro ? (
          <p className="tur-erro" role="alert">
            {erro}
          </p>
        ) : null}
        {turma.souProfessor ? (
          <PainelProfessor turma={turma} ocupado={carregando} executar={executar} />
        ) : (
          <PainelAluno turma={turma} user={user} ocupado={carregando} executar={executar} />
        )}
      </div>
    );
  }

  return (
    <div className="tur-page">
      <PageHeader
        eyebrow="Turmas"
        title="Turmas da escola"
        subtitle="Professor cria a turma e posta missões, listas e temas de redação. Aluno entra com o código de 6 letras. O professor vê só o que a turma erra mais, nunca suas conversas com a Mine."
      />
      {erro ? (
        <p className="tur-erro" role="alert">
          {erro}
        </p>
      ) : null}
      <div className="tur-entrada">
        <form
          className="tur-cartao"
          onSubmit={(e) => {
            e.preventDefault();
            const codigo = codigoEntrar.trim().toUpperCase();
            if (codigo.length !== 6) return setErro("O código tem 6 letras e números.");
            void executar({ acao: "entrar", codigo }, (vista) => {
              if (vista) {
                mineSays(`Bem-vindo à turma ${vista.nome}!`, "happy");
                go("turmas", vista.codigo);
              }
            });
          }}
        >
          <p className="caderno-note">sou aluno</p>
          <h2>Entrar numa turma</h2>
          <label className="tur-campo">
            <span>Código que o professor passou</span>
            <input value={codigoEntrar} onChange={(e) => setCodigoEntrar(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} placeholder="EX.: K7MQ2P" autoCapitalize="characters" className="tur-codigo-campo" />
          </label>
          <button type="submit" className="tur-btn" disabled={carregando || codigoEntrar.length !== 6}>
            {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />} Entrar
          </button>
        </form>
        <form
          className="tur-cartao"
          onSubmit={(e) => {
            e.preventDefault();
            void executar({ acao: "criar", nome: nomeNova }, (vista) => {
              if (vista) {
                setNomeNova("");
                go("turmas", vista.codigo);
              }
            });
          }}
        >
          <p className="caderno-note">sou professor</p>
          <h2>Criar uma turma</h2>
          <label className="tur-campo">
            <span>Nome da turma</span>
            <input value={nomeNova} onChange={(e) => setNomeNova(e.target.value.slice(0, 60))} placeholder="Ex.: 3º B · Química" />
          </label>
          <button type="submit" className="tur-btn" disabled={carregando || nomeNova.trim().length < 2}>
            {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar turma
          </button>
        </form>
      </div>

      <section className="tur-lista" aria-label="Minhas turmas">
        <h2>Minhas turmas</h2>
        {lista === null ? (
          <p className="tur-vazio">
            <Loader2 className="inline h-4 w-4 animate-spin" /> carregando…
          </p>
        ) : lista.length ? (
          <ul>
            {lista.map((t) => (
              <li key={t.codigo}>
                <button type="button" onClick={() => go("turmas", t.codigo)}>
                  <GraduationCap className="h-5 w-5" aria-hidden />
                  <span>
                    <strong>{t.nome}</strong>
                    <small>
                      {t.souProfessor ? "você é o professor" : `prof. ${t.professorNome}`} · {t.totalAlunos} {t.totalAlunos === 1 ? "aluno" : "alunos"} · código {t.codigo}
                    </small>
                  </span>
                  {t.pendentes ? <b className="tur-pend">{t.pendentes} pendente{t.pendentes > 1 ? "s" : ""}</b> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="tur-vazio">Você ainda não está em nenhuma turma.</p>
        )}
      </section>
    </div>
  );
}

function CodigoTurma({ codigo }: { codigo: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      className="tur-codigo"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(codigo);
          setCopiado(true);
          window.setTimeout(() => setCopiado(false), 1500);
        } catch {
          /* sem permissão */
        }
      }}
      title="Copiar o código"
    >
      <span>código da turma</span>
      <b>{codigo}</b>
      {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}

function prazoTexto(prazo: string) {
  if (!prazo) return "";
  const data = new Date(`${prazo}T12:00:00`);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dias = Math.round((data.getTime() - hoje.getTime()) / 86_400_000);
  const quando = data.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  if (dias < 0) return `prazo: ${quando} (passou)`;
  if (dias === 0) return "prazo: hoje";
  return `prazo: ${quando} (${dias} dia${dias > 1 ? "s" : ""})`;
}

function IconeTipo({ tipo }: { tipo: TipoMissao }) {
  const Icone = TIPOS.find((t) => t.id === tipo)?.icone || Target;
  return <Icone className="h-4 w-4" aria-hidden />;
}

type Executar = (corpo: Record<string, unknown>, depois?: (vista: TurmaVista | null) => void) => Promise<void>;

function PainelProfessor({ turma, ocupado, executar }: { turma: TurmaVista; ocupado: boolean; executar: Executar }) {
  const [tipo, setTipo] = useState<TipoMissao>("missao");
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [assunto, setAssunto] = useState("");
  const [prazo, setPrazo] = useState("");
  const calor = turma.calor;

  return (
    <>
      <PageHeader eyebrow="Turma · você é o professor" title={turma.nome} subtitle={`${turma.totalAlunos} ${turma.totalAlunos === 1 ? "aluno" : "alunos"}. Passe o código para a turma entrar.`} />
      <CodigoTurma codigo={turma.codigo} />

      <div className="tur-grade">
        <div className="tur-col">
          <form
            className="tur-cartao"
            onSubmit={(e) => {
              e.preventDefault();
              void executar({ acao: "postar", codigo: turma.codigo, missao: { tipo, titulo, descricao, assunto, prazo } }, (vista) => {
                if (vista) {
                  setTitulo("");
                  setDescricao("");
                  setAssunto("");
                  setPrazo("");
                }
              });
            }}
          >
            <h2>Postar para a turma</h2>
            <div className="tur-tipos" role="radiogroup" aria-label="Tipo">
              {TIPOS.map((t) => {
                const Icone = t.icone;
                return (
                  <button key={t.id} type="button" role="radio" aria-checked={tipo === t.id} onClick={() => setTipo(t.id)}>
                    <Icone className="h-4 w-4" aria-hidden /> {t.nome}
                  </button>
                );
              })}
            </div>
            <label className="tur-campo">
              <span>{tipo === "redacao" ? "Tema da redação" : "Título"}</span>
              <input value={titulo} onChange={(e) => setTitulo(e.target.value.slice(0, 120))} placeholder={tipo === "redacao" ? "Ex.: Desafios da mobilidade urbana no Brasil" : tipo === "lista" ? "Ex.: Lista 3 · Estequiometria" : "Ex.: Estudar o capítulo 4 e fazer o resumo"} />
            </label>
            {tipo !== "redacao" ? (
              <label className="tur-campo">
                <span>Assunto (abre a atividade e os vídeos certos para o aluno)</span>
                <input value={assunto} onChange={(e) => setAssunto(e.target.value.slice(0, 80))} placeholder="Ex.: estequiometria" />
              </label>
            ) : null}
            <label className="tur-campo">
              <span>Instruções (opcional)</span>
              <textarea value={descricao} onChange={(e) => setDescricao(e.target.value.slice(0, 1500))} rows={3} placeholder="O que fazer, como entregar, páginas do livro…" />
            </label>
            <label className="tur-campo tur-campo-curto">
              <span>Prazo (opcional)</span>
              <input type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
            </label>
            <button type="submit" className="tur-btn" disabled={ocupado || titulo.trim().length < 3}>
              {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Postar
            </button>
          </form>

          <section className="tur-cartao">
            <h2>Missões postadas</h2>
            {turma.missoes.length ? (
              <ul className="tur-missoes">
                {turma.missoes.map((m) => (
                  <li key={m.id}>
                    <div className="tur-missao-topo">
                      <span className="tur-tipo">
                        <IconeTipo tipo={m.tipo} /> {TIPOS.find((t) => t.id === m.tipo)?.nome}
                      </span>
                      <button
                        type="button"
                        className="tur-icone"
                        aria-label={`Apagar ${m.titulo}`}
                        onClick={() => {
                          if (window.confirm(`Apagar "${m.titulo}"? Os alunos deixam de ver.`)) void executar({ acao: "apagar", codigo: turma.codigo, missaoId: m.id });
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <strong>{m.titulo}</strong>
                    {m.descricao ? <p>{m.descricao}</p> : null}
                    <div className="tur-progresso">
                      <span className="tur-barra" aria-hidden>
                        <i style={{ width: `${turma.totalAlunos ? (m.feitos / turma.totalAlunos) * 100 : 0}%` }} />
                      </span>
                      <small>
                        {m.feitos}/{turma.totalAlunos} concluíram{m.prazo ? ` · ${prazoTexto(m.prazo)}` : ""}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tur-vazio">Nada postado ainda.</p>
            )}
          </section>
        </div>

        <div className="tur-col">
          <section className="tur-cartao" aria-label="Mapa de dificuldades">
            <h2>Mapa de dificuldades da turma</h2>
            <p className="tur-nota">
              {calor?.compartilharam || 0} de {calor?.totalAlunos || 0} alunos compartilharam os erros. Só aparece quantos alunos erram cada assunto, sem nomes.
            </p>
            {calor && calor.linhas.length ? (
              <ul className="tur-calor">
                {calor.linhas.map((linha) => (
                  <li key={linha.assunto}>
                    <span className="tur-calor-celula" style={{ "--i": linha.intensidade } as React.CSSProperties} aria-hidden />
                    <span className="tur-calor-nome">{linha.assunto}</span>
                    <small>
                      {linha.alunos} aluno{linha.alunos > 1 ? "s" : ""} · {linha.erros} erro{linha.erros > 1 ? "s" : ""}
                    </small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tur-vazio">Quando os alunos compartilharem o caderno de erros, os assuntos mais difíceis aparecem aqui.</p>
            )}
            {calor && calor.linhas[0] ? (
              <button
                type="button"
                className="tur-btn tur-btn-sec"
                onClick={() => {
                  const alvo = calor.linhas[0].assunto;
                  setTipo("lista");
                  setTitulo(`Lista de revisão · ${alvo}`.slice(0, 120));
                  setAssunto(alvo.slice(0, 80));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  mineSays(`Deixei a lista de "${alvo}" no jeito. É só conferir e postar.`, "think");
                }}
              >
                <ClipboardList className="h-4 w-4" /> Passar lista do assunto mais difícil
              </button>
            ) : null}
          </section>

          <section className="tur-cartao">
            <h2>Alunos</h2>
            {turma.alunos && turma.alunos.length ? (
              <ul className="tur-alunos">
                {turma.alunos.map((a) => (
                  <li key={a.id}>
                    <span>{a.nome}</span>
                    {a.compartilhou ? <small>compartilha erros</small> : null}
                    <button
                      type="button"
                      className="tur-icone"
                      aria-label={`Remover ${a.nome}`}
                      onClick={() => {
                        if (window.confirm(`Remover ${a.nome} da turma?`)) void executar({ acao: "remover", codigo: turma.codigo, alunoId: a.id });
                      }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tur-vazio">Ninguém entrou ainda. Passe o código {turma.codigo} para a turma.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function PainelAluno({ turma, user, ocupado, executar }: { turma: TurmaVista; user: User; ocupado: boolean; executar: Executar }) {
  const minhas = useMemo(() => dificuldadesDoCaderno(meuCaderno(user)), [user]);
  const assuntos = Object.entries(minhas).sort((a, b) => b[1] - a[1]);
  const pendentes = turma.missoes.filter((m) => !m.feitaPorMim);

  const abrirMissao = (m: MissaoVista) => {
    if (m.tipo === "redacao") {
      deixarPreset("redacao", { tema: m.titulo });
      go("redacao");
    } else {
      deixarPreset("atividades", { assunto: m.assunto || m.titulo });
      go("atividades");
    }
  };

  return (
    <>
      <PageHeader eyebrow={`Turma · prof. ${turma.professorNome}`} title={turma.nome} subtitle={pendentes.length ? `${pendentes.length} ${pendentes.length === 1 ? "missão pendente" : "missões pendentes"}.` : "Tudo em dia por aqui!"} />
      <div className="tur-grade">
        <div className="tur-col">
          <section className="tur-cartao">
            <h2>Missões da turma</h2>
            {turma.missoes.length ? (
              <ul className="tur-missoes">
                {turma.missoes.map((m) => (
                  <li key={m.id} className={m.feitaPorMim ? "is-feita" : ""}>
                    <div className="tur-missao-topo">
                      <span className="tur-tipo">
                        <IconeTipo tipo={m.tipo} /> {TIPOS.find((t) => t.id === m.tipo)?.nome}
                      </span>
                      {m.prazo ? <small className="tur-prazo">{prazoTexto(m.prazo)}</small> : null}
                    </div>
                    <strong>{m.titulo}</strong>
                    {m.descricao ? <p>{m.descricao}</p> : null}
                    <div className="tur-acoes">
                      <button type="button" className="tur-btn tur-btn-sec" onClick={() => abrirMissao(m)}>
                        {m.tipo === "redacao" ? <NotebookPen className="h-4 w-4" /> : <BookOpenCheck className="h-4 w-4" />} {m.tipo === "redacao" ? "Escrever a redação" : "Fazer agora"}
                      </button>
                      <button
                        type="button"
                        className={`tur-btn ${m.feitaPorMim ? "tur-btn-sec" : ""}`}
                        disabled={ocupado}
                        onClick={() =>
                          void executar({ acao: "marcar", codigo: turma.codigo, missaoId: m.id, feita: !m.feitaPorMim }, (vista) => {
                            if (vista && !m.feitaPorMim) mineSays("Missão cumprida! ✔️", "happy");
                          })
                        }
                      >
                        <Check className="h-4 w-4" /> {m.feitaPorMim ? "Concluída (desfazer)" : "Marcar como feita"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tur-vazio">O professor ainda não postou nada.</p>
            )}
          </section>
        </div>
        <div className="tur-col">
          <section className="tur-cartao">
            <h2>Compartilhar minhas dificuldades</h2>
            <p className="tur-nota">
              Ajude o professor a saber o que revisar. Ele vê só <b>quantos alunos</b> erram cada assunto, sem o seu nome. Suas conversas com a Mine e suas notas continuam só suas.
            </p>
            {assuntos.length ? (
              <ul className="tur-meus">
                {assuntos.slice(0, 12).map(([nome, erros]) => (
                  <li key={nome}>
                    <span>{nome}</span>
                    <b>
                      {erros} erro{erros > 1 ? "s" : ""}
                    </b>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tur-vazio">Seu caderno de erros (aba Provas) está vazio. Faça uma prova ou simulado primeiro.</p>
            )}
            <div className="tur-acoes">
              <button type="button" className="tur-btn" disabled={ocupado || !assuntos.length} onClick={() => void executar({ acao: "dificuldades", codigo: turma.codigo, assuntos: minhas })}>
                <Eye className="h-4 w-4" /> {turma.compartilhando ? "Atualizar o que compartilho" : "Compartilhar"}
              </button>
              {turma.compartilhando ? (
                <button type="button" className="tur-btn tur-btn-sec" disabled={ocupado} onClick={() => void executar({ acao: "dificuldades", codigo: turma.codigo, assuntos: {} })}>
                  <EyeOff className="h-4 w-4" /> Parar de compartilhar
                </button>
              ) : null}
            </div>
          </section>
          <button
            type="button"
            className="tur-sair"
            onClick={() => {
              if (window.confirm(`Sair da turma ${turma.nome}?`)) void executar({ acao: "sair", codigo: turma.codigo }, () => go("turmas"));
            }}
          >
            <LogOut className="h-4 w-4" /> sair da turma
          </button>
        </div>
      </div>
    </>
  );
}

export default TurmasView;
