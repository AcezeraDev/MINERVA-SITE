import React from "react";

const CHUNK_RELOAD_KEY = "minerva-chunk-reload-v1";

function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error || "");
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError|error loading dynamically imported module/i.test(
    message,
  );
}

type Props = {
  children: React.ReactNode;
  resetKey?: string;
};

type State = {
  error: Error | null;
};

/**
 * Guarda global contra tela branca: captura falhas de renderização ou de
 * carregamento de chunk (muito comum logo após um novo deploy na Vercel) e
 * oferece recuperação imediata sem perder os dados do aluno.
 */
export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("[minerva] erro na interface:", error);
    if (isChunkLoadError(error)) {
      try {
        const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || "0");
        if (Date.now() - last > 15_000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Ignora ambientes sem sessionStorage.
      }
    }
  }

  componentDidUpdate(prevProps: Props) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    const chunkError = isChunkLoadError(this.state.error);
    return (
      <div
        role="alert"
        className="mx-auto my-12 max-w-lg rounded-2xl border border-white/15 bg-panel p-6 text-center shadow-xl"
      >
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-mint">Caderno Minerva</p>
        <h2 className="mt-2 font-display text-2xl font-black">
          {chunkError ? "O site acabou de atualizar!" : "Ops, essa folha rasgou"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-white/65">
          {chunkError
            ? "Uma versão nova da Minerva entrou no ar enquanto você estudava. Recarregue para abrir a folha atualizada — seus dados estão salvos."
            : "Algo inesperado aconteceu nesta aba, mas suas matérias e tarefas continuam seguras."}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-mint px-4 py-2.5 text-sm font-black text-ink transition hover:brightness-105"
          >
            Recarregar página
          </button>
          <button
            type="button"
            onClick={() => {
              this.setState({ error: null });
              window.location.hash = "#/home";
            }}
            className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-bold text-white/80 hover:bg-white/[0.1]"
          >
            Voltar ao Início
          </button>
        </div>
      </div>
    );
  }
}
