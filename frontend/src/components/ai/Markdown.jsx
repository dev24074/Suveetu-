import { useState } from "react";
import { Check, Copy } from "lucide-react";

// A small, dependency-free Markdown renderer. It builds React elements only
// (never dangerouslySetInnerHTML), so HTML in a model reply is shown as text.

const SAFE_URL = /^(https?:\/\/|mailto:)/i;
const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\[[^\]\n]+\]\([^)\s]+\))|(\*[^*\s][^*\n]*\*)/g;

function renderInline(text, keyBase) {
  const out = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyBase}-${i++}`;
    if (m[1]) out.push(<code key={key} className="ai-inline-code">{tok.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={key}>{renderInline(tok.slice(2, -2), key)}</strong>);
    else if (m[4]) out.push(<em key={key}>{renderInline(tok.slice(1, -1), key)}</em>);
    else {
      const [, label, url] = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      out.push(
        SAFE_URL.test(url) ? (
          <a key={key} href={url} target="_blank" rel="noopener noreferrer">{label}</a>
        ) : (
          label
        )
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function CodeBlock({ code, lang }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable (e.g. insecure context): do nothing */
    }
  };
  return (
    <div className="ai-code">
      <div className="ai-code-bar">
        <span>{lang || "code"}</span>
        <button type="button" onClick={copy} aria-label="Copy code">
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  );
}

function parseBlocks(src) {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;
  const isSpecial = (l) =>
    /^```/.test(l) || /^#{1,6}\s/.test(l) || /^\s*[-*+]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l) || /^>\s?/.test(l);

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = line.match(/^```\s*([\w+#-]*)/);
    if (fence) {
      const code = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
      i++; // closing fence (or end of text while streaming/unclosed)
      blocks.push({ type: "code", lang: fence[1], code: code.join("\n") });
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { blocks.push({ type: "h", level: h[1].length, text: h[2] }); i++; continue; }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*+]\s+/, ""));
      blocks.push({ type: "ul", items });
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ""));
      blocks.push({ type: "ol", items });
      continue;
    }
    if (/^>\s?/.test(line)) {
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push({ type: "quote", text: q.join(" ") });
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !(para.length && isSpecial(lines[i]))) para.push(lines[i++]);
    blocks.push({ type: "p", text: para.join("\n") });
  }
  return blocks;
}

export default function Markdown({ text }) {
  return (
    <div className="ai-md">
      {parseBlocks(text).map((b, n) => {
        const k = `b${n}`;
        switch (b.type) {
          case "code": return <CodeBlock key={k} code={b.code} lang={b.lang} />;
          case "h": {
            const Tag = b.level <= 2 ? "h3" : "h4";
            return <Tag key={k}>{renderInline(b.text, k)}</Tag>;
          }
          case "ul": return <ul key={k}>{b.items.map((t, j) => <li key={j}>{renderInline(t, `${k}-${j}`)}</li>)}</ul>;
          case "ol": return <ol key={k}>{b.items.map((t, j) => <li key={j}>{renderInline(t, `${k}-${j}`)}</li>)}</ol>;
          case "quote": return <blockquote key={k}>{renderInline(b.text, k)}</blockquote>;
          default:
            return (
              <p key={k}>
                {b.text.split("\n").map((ln, j, arr) => (
                  <span key={j}>{renderInline(ln, `${k}-${j}`)}{j < arr.length - 1 ? <br /> : null}</span>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
