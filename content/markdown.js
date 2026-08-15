(() => {
  "use strict";

  const escapeHtml = (value = "") => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  const safeUrl = (raw = "") => {
    const url = String(raw).trim();
    if (/^(https?:|mailto:|obsidian:|#|\/)/i.test(url)) return escapeHtml(url);
    return "#";
  };

  const inline = (source) => {
    let text = escapeHtml(source);
    text = text.replace(/!\[([^\]]*)\]\(([^\s)]+)(?:\s+&quot;([^&]*)&quot;)?\)/g,
      (_m, alt, url, title) => `<img src="${safeUrl(url)}" alt="${alt}"${title ? ` title="${title}"` : ""} loading="lazy">`);
    text = text.replace(/\[([^\]]+)\]\(([^\s)]+)(?:\s+&quot;([^&]*)&quot;)?\)/g,
      (_m, label, url, title) => `<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer"${title ? ` title="${title}"` : ""}>${label}</a>`);
    text = text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, target, alias) =>
      `<button class="rse-md-wikilink" type="button" data-rse-wikilink="${escapeHtml(target.trim())}">[[${escapeHtml(alias?.trim() || target.trim())}]]</button>`);
    text = text.replace(/`([^`\n]+)`/g, "<code>$1</code>");
    text = text.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/__([^_\n]+)__/g, "<strong>$1</strong>");
    text = text.replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
    text = text.replace(/==([^=\n]+)==/g, "<mark>$1</mark>");
    text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    text = text.replace(/(^|[^_])_([^_\n]+)_(?!_)/g, "$1<em>$2</em>");
    text = text.replace(/\[(\d{1,2}:\d{2}(?::\d{2})?)\]/g,
      '<button class="rse-md-timestamp" type="button" data-rse-time="$1">[$1]</button>');
    return text;
  };

  const isTableDivider = (line) => {
    const parts = line.trim().replace(/^\||\|$/g, "").split("|").map((v) => v.trim());
    return parts.length > 1 && parts.every((v) => /^:?-{3,}:?$/.test(v));
  };
  const tableRow = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((v) => v.trim());

  const render = (markdown = "") => {
    const lines = String(markdown).replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let i = 0;
    let inCode = false;
    let codeLang = "";
    let code = [];
    let listType = null;
    let paragraph = [];

    const closeParagraph = () => {
      if (paragraph.length) {
        out.push(`<p>${inline(paragraph.join(" "))}</p>`);
        paragraph = [];
      }
    };
    const closeList = () => {
      if (listType) {
        out.push(`</${listType}>`);
        listType = null;
      }
    };

    if (lines[0]?.trim() === "---") {
      const end = lines.slice(1).findIndex((line) => line.trim() === "---");
      if (end >= 0) {
        const fm = lines.slice(1, end + 1).join("\n");
        out.push(`<details class="rse-md-frontmatter"><summary>YAML frontmatter</summary><pre><code>${escapeHtml(fm)}</code></pre></details>`);
        i = end + 2;
      }
    }

    while (i < lines.length) {
      const line = lines[i];
      const fence = line.match(/^```\s*([\w#+.-]*)\s*$/);
      if (fence) {
        closeParagraph(); closeList();
        if (!inCode) { inCode = true; codeLang = fence[1] || ""; code = []; }
        else {
          const cls = codeLang ? ` class="language-${escapeHtml(codeLang)}"` : "";
          out.push(`<pre><code${cls}>${escapeHtml(code.join("\n"))}</code></pre>`);
          inCode = false; codeLang = ""; code = [];
        }
        i += 1; continue;
      }
      if (inCode) { code.push(line); i += 1; continue; }

      if (line.includes("|") && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
        closeParagraph(); closeList();
        const headers = tableRow(line); i += 2; const rows = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim()) { rows.push(tableRow(lines[i])); i += 1; }
        out.push(`<div class="rse-md-table-wrap"><table><thead><tr>${headers.map((h) => `<th>${inline(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${headers.map((_h, idx) => `<td>${inline(row[idx] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
        continue;
      }

      if (!line.trim()) { closeParagraph(); closeList(); i += 1; continue; }
      if (/^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) { closeParagraph(); closeList(); out.push("<hr>"); i += 1; continue; }

      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        closeParagraph(); closeList();
        const level = heading[1].length;
        out.push(`<h${level}>${inline(heading[2])}</h${level}>`); i += 1; continue;
      }

      const callout = line.match(/^>\s*\[!([A-Za-z0-9_-]+)\][+-]?\s*(.*)$/);
      if (callout) {
        closeParagraph(); closeList();
        const type = callout[1].toLowerCase();
        const title = callout[2] || callout[1];
        const body = [];
        i += 1;
        while (i < lines.length && /^>/.test(lines[i])) { body.push(lines[i].replace(/^>\s?/, "")); i += 1; }
        out.push(`<aside class="rse-md-callout rse-md-callout-${escapeHtml(type)}"><div class="rse-md-callout-title">${inline(title)}</div><div>${body.map((v) => inline(v)).join("<br>")}</div></aside>`);
        continue;
      }

      const quote = line.match(/^>\s?(.*)$/);
      if (quote) {
        closeParagraph(); closeList(); const q = [quote[1]]; i += 1;
        while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, "")); i += 1; }
        out.push(`<blockquote>${q.map((v) => inline(v)).join("<br>")}</blockquote>`); continue;
      }

      const task = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/);
      if (task) {
        closeParagraph(); if (listType !== "ul") { closeList(); out.push('<ul class="rse-md-list">'); listType = "ul"; }
        const checked = task[1].toLowerCase() === "x";
        out.push(`<li class="rse-md-task"><input type="checkbox" disabled${checked ? " checked" : ""}><span>${inline(task[2])}</span></li>`); i += 1; continue;
      }
      const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
      if (unordered) {
        closeParagraph(); if (listType !== "ul") { closeList(); out.push('<ul class="rse-md-list">'); listType = "ul"; }
        out.push(`<li>${inline(unordered[1])}</li>`); i += 1; continue;
      }
      const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
      if (ordered) {
        closeParagraph(); if (listType !== "ol") { closeList(); out.push('<ol class="rse-md-list">'); listType = "ol"; }
        out.push(`<li>${inline(ordered[1])}</li>`); i += 1; continue;
      }

      const flashcard = line.match(/^(.+?)\s*::\s*(.+)$/);
      if (flashcard) {
        closeParagraph(); closeList();
        out.push(`<details class="rse-md-flashcard"><summary>${inline(flashcard[1])}</summary><div>${inline(flashcard[2])}</div></details>`); i += 1; continue;
      }

      closeList(); paragraph.push(line.trim()); i += 1;
    }

    if (inCode) {
      const cls = codeLang ? ` class="language-${escapeHtml(codeLang)}"` : "";
      out.push(`<pre><code${cls}>${escapeHtml(code.join("\n"))}</code></pre>`);
    }
    closeParagraph(); closeList();
    return out.join("\n");
  };

  const timestampToSeconds = (value = "") => {
    const parts = String(value).split(":").map(Number);
    if (parts.some(Number.isNaN)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  };

  window.RSEMarkdown = { render, escapeHtml, timestampToSeconds };
})();
