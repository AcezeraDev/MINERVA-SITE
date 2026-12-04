import React, { memo, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FlaskConical,
  Info,
  Lightbulb,
  ListChecks,
  Sigma,
  Sparkles,
  Star,
  Table2,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { MineCitation } from "./MineSources";
import { isSitePage } from "./SitePreview";
import { ProjectCard } from "./monitor/ProjectCard";
import { BLOCO_LANGS, ESTUDO_LANGS, NOMES_NOVOS_CHEGANDO, NOVOS_LANGS } from "./blocos/base";
import { InlineRunner } from "./CodeRunner";
// Blocos e gráficos só baixam quando aparecem numa resposta (auditoria 03/12).
const BlocoInterativo = lazyBloco(() => import("./blocos/Blocos").then((m) => m.BlocoInterativo));
const BlocoEstudo = lazyBloco(() => import("./blocos/Estudo").then((m) => m.BlocoEstudo));
const BlocoNovo = lazyBloco(() => import("./blocos/Novos").then((m) => m.BlocoNovo));
const BlocoVideos = lazyBloco(() => import("./blocos/Videos").then((m) => m.BlocoVideos));
const MineChart = lazyBloco(() => import("./MineChart").then((m) => m.MineChart));
const MineSvgFigure = lazyBloco(() => import("./MineChart").then((m) => m.MineSvgFigure));

/** React.lazy que mostra o próprio `fallback` (o código cru) enquanto baixa. */
function lazyBloco<P extends { fallback: React.ReactNode }>(load: () => Promise<React.ComponentType<P>>) {
  const Lazy = React.lazy(() => load().then((component) => ({ default: component as React.ComponentType<unknown> })));
  return function BlocoSobDemanda(props: P) {
    return (
      <React.Suspense fallback={props.fallback}>
        <Lazy {...(props as object)} />
      </React.Suspense>
    );
  };
}
import { emoji3dPath, splitLeadingEmoji } from "../../shared/emoji-3d.mjs";
import { runnableLanguage } from "./runner";
import { CALLOUT_TITLES, labelOf, parseBlocks, parseInline, type Block, type CalloutKind, type InlineToken, type ListBlock } from "../../shared/chat-markdown.mjs";
import { GLOSS_OPEN, definitionOf, splitMarked, type GlossaryTerm } from "../../shared/chat-glossary.mjs";
import { MineFileCard } from "./MineFile";

/*
 * Corpo escrito de uma resposta da Mine, com a cara de um caderno de estudo:
 * fórmula em quadro quadriculado, código numa janela com a linguagem e o botão
 * de copiar, cartões de dica/atenção/definição, tabela com cabeçalho fixo e
 * marca-texto de verdade. O que é cada pedaço vem de shared/chat-markdown.mjs;
 * aqui só se decide a aparência.
 *
 * KaTeX e highlight.js são baixados sob demanda, na primeira resposta que tiver
 * fórmula ou código. Até lá o bloco aparece com o texto cru em fonte mono, sem
 * pular de lugar quando o módulo chega.
 */

// ---------------------------------------------------------------------------
// Carregamento sob demanda

type KatexRender = (tex: string, options: { displayMode: boolean; throwOnError: boolean; strict: string; output: string }) => string;
type Highlighter = (code: string, lang: string) => string | null;

function lazyModule<T>(load: () => Promise<T>) {
  let value: T | null = null;
  let promise: Promise<T> | null = null;
  const listeners = new Set<() => void>();
  const get = () => {
    if (!promise) {
      promise = load().then((loaded) => {
        value = loaded;
        listeners.forEach((listener) => listener());
        return loaded;
      });
      promise.catch(() => {
        // Sem rede no meio do caminho: o texto cru continua na tela.
        promise = null;
      });
    }
    return value;
  };
  return function useModule(enabled: boolean): T | null {
    const [, force] = useState(0);
    useEffect(() => {
      if (!enabled) return;
      const listener = () => force((tick) => tick + 1);
      listeners.add(listener);
      get();
      return () => {
        listeners.delete(listener);
      };
    }, [enabled]);
    return enabled ? value : null;
  };
}

const useKatex = lazyModule<KatexRender>(async () => {
  const [katex] = await Promise.all([import("katex"), import("katex/dist/katex.min.css")]);
  return katex.default.renderToString as unknown as KatexRender;
});

const useHighlighter = lazyModule<Highlighter>(async () => (await import("./highlight")).highlightCode);

// ---------------------------------------------------------------------------
// Inline

function renderTokens(tokens: InlineToken[], keyPrefix = "t"): React.ReactNode[] {
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (token.type) {
      case "cite": {
        // "[2][3]" vira um selo só: o primeiro número de uma sequência leva
        // todos, e os seguintes não desenham nada.
        if (tokens[index - 1]?.type === "cite") return null;
        const indexes: number[] = [];
        for (let next = index; tokens[next]?.type === "cite"; next += 1) indexes.push((tokens[next] as { index: number }).index);
        return <MineCitation key={key} indexes={indexes} />;
      }
      case "text":
        return token.text.includes(GLOSS_OPEN) ? <GlossText key={key} text={token.text} /> : <React.Fragment key={key}>{token.text}</React.Fragment>;
      case "code":
        return <code key={key} className="mrt-code-inline">{token.text.replace(GLOSS_MARKS, "")}</code>;
      case "math":
        return <InlineMath key={key} tex={token.tex} />;
      case "strong":
        return <strong key={key}>{renderTokens(token.children, key)}</strong>;
      case "em":
        return <em key={key}>{renderTokens(token.children, key)}</em>;
      case "mark":
        return <mark key={key} className="mrt-mark">{renderTokens(token.children, key)}</mark>;
      case "del":
        return <del key={key}>{renderTokens(token.children, key)}</del>;
      case "link":
        return (
          <a key={key} href={token.href} target="_blank" rel="noreferrer noopener" className="mrt-link">
            {renderTokens(token.children, key)}
            <ExternalLink aria-hidden className="mrt-link__icon" />
          </a>
        );
      default:
        return null;
    }
  });
}

function Inline({ text }: { text: string }) {
  const tokens = useMemo(() => parseInline(text), [text]);
  return <>{renderTokens(tokens)}</>;
}

/** Texto de uma linha com negrito, fórmula e código, para os blocos interativos. */
export const MineInline = Inline;

// ---------------------------------------------------------------------------
// Glossário: termo sublinhado com a explicação ao passar o mouse ou tocar.
// As marcas vêm de markGlossary (MineMessageText); aqui só se lê.

const GlossaryContext = React.createContext<GlossaryTerm[]>([]);
export const MineGlossaryProvider = GlossaryContext.Provider;
const GLOSS_MARKS = /[]/g;

function GlossText({ text }: { text: string }) {
  const terms = React.useContext(GlossaryContext);
  return (
    <>
      {splitMarked(text).map((part, index) => {
        if (part.type === "text") return <React.Fragment key={index}>{part.text}</React.Fragment>;
        const def = definitionOf(part.text, terms);
        if (!def) return <React.Fragment key={index}>{part.text}</React.Fragment>;
        return (
          <span key={index} className="mrt-gloss" tabIndex={0} aria-label={`${part.text}: ${def}`}>
            {part.text}
            <span className="mrt-gloss__tip" role="tooltip" aria-hidden>
              <strong>{part.text}</strong>
              {def}
            </span>
          </span>
        );
      })}
    </>
  );
}

const InlineMath = memo(function InlineMath({ tex }: { tex: string }) {
  const render = useKatex(true);
  const html = useMemo(() => {
    if (!render) return null;
    try {
      return render(tex, { displayMode: false, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
    } catch {
      return null;
    }
  }, [render, tex]);
  if (!html) return <code className="mrt-code-inline mrt-tex-raw">{tex}</code>;
  // Saída do KaTeX com trust desligado (padrão): não aceita \href nem HTML cru.
  return <span className="mrt-math-inline" dangerouslySetInnerHTML={{ __html: html }} />;
});

// ---------------------------------------------------------------------------
// Blocos

function CopyChip({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      className="mrt-copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          // Área de transferência bloqueada: nada a fazer em silêncio.
        }
      }}
      aria-label={copied ? "Copiado" : label}
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span>{copied ? "Copiado" : "Copiar"}</span>
    </button>
  );
}

const MathBlock = memo(function MathBlock({ tex, open }: { tex: string; open: boolean }) {
  const render = useKatex(!open);
  const html = useMemo(() => {
    if (!render || open) return null;
    try {
      return render(tex, { displayMode: true, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
    } catch {
      return null;
    }
  }, [render, tex, open]);
  // Fórmula curta (uma igualdade, uma lista de valores) não precisa de
  // cabeçalho: um quadro inteiro por "a = 2" deixava a resolução comprida e
  // repetitiva. Fica só o quadriculado, com o copiar aparecendo no hover.
  const compact = !open && tex.length <= 80 && !tex.includes("\\\\") && !tex.includes("\\begin");
  if (compact) {
    return (
      <figure className="mrt-formula mrt-formula--compact">
        <Sigma aria-hidden className="mrt-formula__mark" />
        {html ? (
          <div className="mrt-formula__body" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <div className="mrt-formula__body">
            <code className="mrt-tex-raw">{tex}</code>
          </div>
        )}
        <span className="mrt-formula__copy">
          <CopyChip text={tex} label="Copiar fórmula em LaTeX" />
        </span>
      </figure>
    );
  }
  return (
    <figure className="mrt-formula">
      <figcaption className="mrt-formula__bar">
        <span className="mrt-chip">
          <Sigma aria-hidden />
          Fórmula
        </span>
        {!open ? <CopyChip text={tex} label="Copiar fórmula em LaTeX" /> : null}
      </figcaption>
      {html ? (
        <div className="mrt-formula__body" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <div className="mrt-formula__body">
          <code className="mrt-tex-raw">{tex}</code>
        </div>
      )}
    </figure>
  );
});

const LANGUAGE_NAMES: Record<string, string> = {
  js: "JavaScript",
  javascript: "JavaScript",
  jsx: "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  tsx: "TypeScript",
  py: "Python",
  python: "Python",
  java: "Java",
  c: "C",
  cpp: "C++",
  "c++": "C++",
  cs: "C#",
  csharp: "C#",
  html: "HTML",
  xml: "XML",
  css: "CSS",
  sql: "SQL",
  bash: "Terminal",
  sh: "Terminal",
  shell: "Terminal",
  json: "JSON",
  php: "PHP",
  kotlin: "Kotlin",
  kt: "Kotlin",
};

const CHART_LANGS = new Set(["grafico", "gráfico", "chart"]);

/**
 * Bloco de código. ```grafico vira gráfico e ```svg vira esquema (MineChart);
 * página HTML completa vira prévia do site funcionando;
 * Python e JavaScript ganham o botão Executar.
 */
const NOMES_CHEGANDO: Record<string, string> = {
  flashcards: "Montando os flashcards…",
  plano: "Montando o plano…",
  numeros: "Separando os números…",
  "números": "Separando os números…",
  colunas: "Arrumando as colunas…",
  texto: "Escrevendo o texto…",
  avaliacao: "Preparando a avaliação…",
  "avaliação": "Preparando a avaliação…",
  calculadora: "Montando a calculadora…",
  "lista-imagens": "Separando as fotos…",
  videos: "Procurando os vídeos…",
  ...NOMES_NOVOS_CHEGANDO,
};

/** Enquanto o JSON de um bloco de estudo chega, um aviso no lugar do código cru. */
function BlocoChegando({ lang }: { lang: string }) {
  return (
    <div className="mrt-chegando" role="status">
      <span className="mrt-chegando__ponto" aria-hidden />
      {NOMES_CHEGANDO[lang] || "Montando…"}
    </div>
  );
}

const CodeBlock = memo(function CodeBlock({ code: raw, lang, open, streaming = false }: { code: string; lang: string; open: boolean; streaming?: boolean }) {
  // Termo do glossário nunca é marcado em código; se escapar, sai aqui.
  const code = raw.replace(GLOSS_MARKS, "");
  // Arquivo para baixar (PDF, Word, Excel, HTML): cartão próprio, inclusive enquanto chega.
  // Bloco aberto numa resposta que JÁ terminou = arquivo cortado: o cartão
  // mostra o que chegou em vez de girar "Montando…" para sempre.
  if (lang === "arquivo") return <MineFileCard code={code} open={open && streaming} cortado={open && !streaming} />;
  // Gráfico e esquema só se desenham com a cerca fechada; chegando, aparecem como código.
  if (!open && CHART_LANGS.has(lang)) return <MineChart source={code} fallback={<CodeBox code={code} lang="json" open={false} />} />;
  if (!open && (lang === "svg" || (lang === "xml" && /^\s*<svg[\s>]/i.test(code)))) return <MineSvgFigure source={code} fallback={<CodeBox code={code} lang="xml" open={false} />} />;
  // Projeto (````projeto) e página HTML inteira abrem no monitor ao lado do chat,
  // inclusive enquanto chegam (o monitor mostra o código sendo escrito).
  if (lang === "projeto") return <ProjectCard code={code} source="projeto" open={open} streaming={streaming} />;
  // Quiz, linha do tempo, mapa, gráfico de função, timer e ditado (src/chat/blocos/).
  if (!open && BLOCO_LANGS.has(lang)) return <BlocoInterativo lang={lang} code={code} fallback={<CodeBox code={code} lang="json" open={false} />} />;
  // Flashcards, plano, números, colunas, texto, avaliação, calculadora e lista com fotos (21/nov/2026).
  if (ESTUDO_LANGS.has(lang)) return open ? <BlocoChegando lang={lang} /> : <BlocoEstudo lang={lang} code={code} fallback={<CodeBox code={code} lang="json" open={false} />} />;
  // Laboratório, passos, roteiro, dois jeitos, correção na foto, podcast e slides (25/nov/2026).
  if (NOVOS_LANGS.has(lang)) return open ? <BlocoChegando lang={lang} /> : <BlocoNovo lang={lang} code={code} fallback={<CodeBox code={code} lang="json" open={false} />} />;
  // Série de vídeos do YouTube que tocam no próprio chat (23/nov/2026).
  if (lang === "videos" || lang === "youtube") return open ? <BlocoChegando lang="videos" /> : <BlocoVideos code={code} fallback={<CodeBox code={code} lang="json" open={false} />} />;
  if (isSitePage(code, lang)) return <ProjectCard code={code} source="html" open={open} streaming={streaming} />;
  const runnable = !open ? runnableLanguage(lang) : null;
  if (!runnable) return <CodeBox code={code} lang={lang} open={open} />;
  return (
    <div className="mrt-runnable">
      <CodeBox code={code} lang={lang} open={false} />
      <InlineRunner language={runnable} code={code} />
    </div>
  );
});

const CodeBox = memo(function CodeBox({ code, lang, open }: { code: string; lang: string; open: boolean }) {
  // Enquanto o bloco ainda está chegando, realçar a cada token só gastaria
  // CPU: a cor entra de uma vez quando a cerca fecha.
  const highlight = useHighlighter(Boolean(lang) && !open);
  const html = useMemo(() => (highlight && !open ? highlight(code, lang) : null), [highlight, code, lang, open]);
  const lines = code.split("\n").length;
  const name = LANGUAGE_NAMES[lang] || (lang ? lang.toUpperCase() : "Código");
  return (
    <figure className="mrt-codebox">
      <figcaption className="mrt-codebox__bar">
        <span className="mrt-codebox__dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span className="mrt-chip">
          <Code2 aria-hidden />
          {name}
        </span>
        <span className="mrt-codebox__meta">{lines} {lines === 1 ? "linha" : "linhas"}</span>
        {!open ? <CopyChip text={code} label={`Copiar código ${name}`} /> : null}
      </figcaption>
      <div className="mrt-codebox__scroll">
        <div className="mrt-codebox__gutter" aria-hidden>
          {Array.from({ length: lines }, (_, index) => (
            <span key={index}>{index + 1}</span>
          ))}
        </div>
        {html ? (
          <pre className="mrt-codebox__pre">
            <code className="hljs" dangerouslySetInnerHTML={{ __html: html }} />
          </pre>
        ) : (
          <pre className="mrt-codebox__pre">
            <code>{code}</code>
          </pre>
        )}
      </div>
    </figure>
  );
});

// Coluna numérica ("R$ 15,00", "42%", "3,14") alinha à direita com algarismos
// de largura fixa, como numa planilha.
const NUMERIC_CELL = /^[-+−]?\s*(?:R\$|US\$|\$|€)?\s*[\d.,]+\s*(?:%|°C?|km|kg|m|cm|mm|g|s|h|min)?$/i;

function TableBlock({ block }: { block: Extract<Block, { type: "table" }> }) {
  const numeric = block.header.map((_, column) => {
    const cells = block.rows.map((row) => row[column]).filter((cell) => cell && cell !== "-" && cell !== "—");
    return cells.length > 0 && cells.every((cell) => NUMERIC_CELL.test(cell.replace(/\*\*/g, "")));
  });
  // Copiar com tabulação: cola célula por célula no Excel e no Planilhas.
  const plain = (cell: string) => cell.replace(GLOSS_MARKS, "").replace(/\*\*|==|`/g, "").replace(/\$([^$]+)\$/g, "$1");
  const tsv = [block.header, ...block.rows].map((row) => row.map(plain).join("\t")).join("\n");
  return (
    <figure className="mrt-tablecard" style={{ "--mrt-cols": block.header.length } as React.CSSProperties}>
      <figcaption className="mrt-tablecard__bar">
        <span className="mrt-chip mrt-chip--table">
          <Table2 aria-hidden />
          Tabela
        </span>
        <span className="mrt-tablecard__meta">
          {block.rows.length} {block.rows.length === 1 ? "linha" : "linhas"}
        </span>
        <CopyChip text={tsv} label="Copiar tabela para colar no Excel" />
      </figcaption>
    <div className="mrt-table" role="region" aria-label="Tabela" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {block.header.map((cell, column) => (
              <th key={column} style={{ textAlign: numeric[column] ? "right" : block.align[column] }}>
                <Inline text={cell} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, column) => (
                <td
                  key={column}
                  className={numeric[column] ? "mrt-num" : column === 0 && cell.length <= 14 ? "mrt-nowrap" : undefined}
                  style={{ textAlign: numeric[column] ? "right" : block.align[column] }}
                >
                  <Inline text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </figure>
  );
}

const CALLOUT_ICONS: Record<CalloutKind, LucideIcon> = {
  tip: Lightbulb,
  warning: AlertTriangle,
  important: Star,
  example: FlaskConical,
  definition: BookMarked,
  summary: ListChecks,
  fun: Sparkles,
  mistake: XCircle,
  note: Info,
};

function CalloutBlock({ block, streaming }: { block: Extract<Block, { type: "callout" }>; streaming: boolean }) {
  const Icon = CALLOUT_ICONS[block.kind];
  return (
    <aside className={`mrt-callout mrt-callout--${block.kind}`} aria-label={CALLOUT_TITLES[block.kind]}>
      <span className="mrt-callout__icon" aria-hidden>
        <Icon />
      </span>
      <div className="mrt-callout__body">
        <p className="mrt-callout__title">
          <span>{CALLOUT_TITLES[block.kind]}</span>
          {block.title ? (
            <>
              <span aria-hidden className="mrt-callout__sep">·</span>
              <span className="mrt-callout__subtitle"><Inline text={block.title} /></span>
            </>
          ) : null}
        </p>
        <Blocks blocks={block.children} streaming={streaming} />
      </div>
    </aside>
  );
}

function ListView({ list, depth = 0 }: { list: ListBlock; depth?: number }) {
  const Tag = list.ordered ? "ol" : "ul";
  return (
    <Tag
      className={`mrt-list ${list.ordered ? "mrt-list--steps" : "mrt-list--bullets"} ${depth ? "mrt-list--nested" : ""}`}
      start={list.ordered && list.start !== 1 ? list.start : undefined}
    >
      {list.items.map((item, index) => (
        <li key={index} className="mrt-list__item">
          {list.ordered ? (
            <span className="mrt-list__marker" aria-hidden>
              {list.start + index}
            </span>
          ) : (
            <span className="mrt-list__bullet" aria-hidden />
          )}
          <div className="mrt-list__content">
            <Paragraph text={item.text} bare />
            {item.children?.map((child, childIndex) => (
              <ListView key={childIndex} list={child} depth={depth + 1} />
            ))}
          </div>
        </li>
      ))}
    </Tag>
  );
}

function Paragraph({ text, bare = false }: { text: string; bare?: boolean }) {
  const label = labelOf(text);
  const content = label ? (
    <>
      <span className="mrt-label">{label.label}</span> <Inline text={label.rest} />
    </>
  ) : (
    <Inline text={text} />
  );
  if (bare) return <p className="mrt-p mrt-p--bare">{content}</p>;
  return <p className="mrt-p">{content}</p>;
}

/**
 * Título com o emoji do começo em 3D (Fluent Emoji, public/emoji/). Emoji fora
 * do conjunto continua o do sistema; o texto do título não muda.
 */
function HeadingText({ text }: { text: string }) {
  const { emoji, rest } = splitLeadingEmoji(text);
  const src = emoji ? emoji3dPath(emoji) : "";
  if (!emoji) return <Inline text={text} />;
  return (
    <>
      {src ? (
        <img className="mrt-emoji3d" src={src} alt={emoji} width={28} height={28} draggable={false} decoding="async" />
      ) : (
        <span className="mrt-emoji-native">{emoji}</span>
      )}
      <span className="mrt-heading-text">
        <Inline text={rest} />
      </span>
    </>
  );
}

function Blocks({ blocks, streaming }: { blocks: Block[]; streaming: boolean }) {
  return (
    <>
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`;
        switch (block.type) {
          case "heading":
            return block.level <= 2 ? (
              <h3 key={key} className="mrt-h2">
                <span className="mrt-h2__mark" aria-hidden />
                <HeadingText text={block.text} />
              </h3>
            ) : (
              <h4 key={key} className="mrt-h3">
                <HeadingText text={block.text} />
              </h4>
            );
          case "paragraph":
            return <Paragraph key={key} text={block.text} />;
          case "rule":
            return <hr key={key} className="mrt-rule" />;
          case "code":
            return <CodeBlock key={key} code={block.code} lang={block.lang} open={block.open} streaming={streaming} />;
          case "math":
            return <MathBlock key={key} tex={block.tex} open={block.open} />;
          case "table":
            return <TableBlock key={key} block={block} />;
          case "callout":
            return <CalloutBlock key={key} block={block} streaming={streaming} />;
          case "quote":
            return (
              <blockquote key={key} className="mrt-quote">
                <Blocks blocks={block.children} streaming={streaming} />
              </blockquote>
            );
          case "list":
            return <ListView key={key} list={block} />;
          case "chips":
            return (
              <p key={key} className="mrt-selos">
                {block.items.map((item, i) => (
                  <span key={i} className={`mrt-selo${/^fonte\s*:/i.test(item) ? " is-fonte" : ""}`}>
                    <Inline text={item} />
                  </span>
                ))}
              </p>
            );
          default:
            return null;
        }
      })}
    </>
  );
}

/** Texto de uma resposta da Mine, já sem os marcadores de imagem. */
export function MineRichText({ text, streaming = false }: { text: string; streaming?: boolean }) {
  const blocks = useMemo(() => parseBlocks(text, { streaming }), [text, streaming]);
  if (!blocks.length) return null;
  return (
    <div className="mrt">
      <Blocks blocks={blocks} streaming={streaming} />
    </div>
  );
}
