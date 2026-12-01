# Changelog

## 1.2.0 — 1 December 2026

- **Automatic MCP setup:** All four client setup commands copy the bundled server
  to `.zotero/mcp/server.cjs` and configure its project path without a file picker.
  Run setup again after extension updates to refresh the copy, then restart the
  client server. Changed files are backed up; unsaved editor changes block setup.
- **Optional PDF-to-Markdown:** Save PDF-only mode or the selected OCRia-nano-1
  / Granite Docling V2 500M model per project. The Zotero gear menu shows download
  sizes and installs runtimes, weights and caches under `.zotero/ocr/`.
- **Markdown in Zotero:** Enabled, installed OCR adds an independent Markdown
  attachment after PDF imports. Existing PDFs stay intact; interrupted Markdown
  uploads resume without creating duplicate attachments.
- **Markdown-first MCP reading:** Source content prefers existing Markdown;
  project context reports the saved preference and actual local availability.

## 1.1.1 — 1 December 2026

- **English extension page:** Translated the complete details page and changelog
  into English, including setup instructions, help and release history.

## 1.1.0 — 11 November 2026

- **MCP research:** OpenAlex with a Crossref fallback. New tools check individual
  references and bibliographies, provide citation data and retrieve freely
  accessible full text from OpenAlex, publication pages and archives.
- **Source checks:** When PubCheck is unavailable or finds no match, Crossref and
  OpenAlex compare titles, authors and publication years. Retraction status
  remains unresolved if the retraction check is unavailable.
- **DOI resolution:** If Crossref finds no match or is unavailable, DataCite and,
  if needed, OpenAlex are tried next. The preview identifies the metadata provider.

## 1.0.0 — 4 November 2026

- **Extension page:** Dedicated changelog tab and compact details page with
  a quick start guide and license information.
- **Project references:** Browse libraries and collections, select sources,
  insert citations and explicitly update the project bibliography.
- **Stable citation keys:** Preview changes, check for duplicates and migrate
  keys with backups of affected bibliography and LaTeX files.
- **Optional AI integration:** MCP setup for VS Code / Copilot, Codex, Claude
  and Cursor; research, source editing, notes and PDF sharing.
- **TikZ in LaTeX projects:** Render figures locally, receive PDF and PNG previews
  and inherit the main document's font or choose one explicitly.
- **License information:** Project code under MIT; complete third-party license
  texts and CSL attribution, checked automatically during packaging.
- **Updated build dependencies:** Fixed reported security vulnerabilities in
  the packaging tool and its dependencies.

## 0.7.2

- **VS Code / Copilot:** Project-specific MCP setup through the extension.
- **Consistent MCP setup:** Commands for VS Code / Copilot, Codex, Claude
  and Cursor with an explicitly selected server file.

## 0.7.1

- **Fixed font detection:** Local font packages are evaluated once, preserving
  their original options. Preamble paths are resolved relative to the project folder.
- Separated main file discovery from font detection and shortened the tool description.

## 0.7.0

- **Fonts for TikZ:** Pass an optional `font` or inherit the font settings from
  the main `.tex` file. Use `texFile` to select the main file explicitly.
- **LuaLaTeX and XeLaTeX:** Named fonts apply only to the figure; the result
  reports the compiler used and the source of the font settings.

## 0.6.0

- **TikZ via MCP:** `tikz_render` creates `figures/` automatically, saves
  editable figures and returns a PDF and PNG preview.
- **Edit existing figures:** Changes are checked against the previously read
  file contents; failed compilation leaves the source unchanged.

## 0.5.0

- **MCP setup:** Project-level Cursor connection; explicitly select the server
  file for Cursor, Codex and Claude, with validation and cancellation without changes.
- **Flexible setup:** Select the library, bibliography file and citation style
  separately; switching bibliography files updates LaTeX references.
- **Citations and source sync:** Import sources directly when citing, sync the
  checkbox selection and check for potential duplicates.
- **Rename citation keys:** **Migrate existing citation keys** previews the
  planned changes before applying them and backs up the original files.
- **Expanded AI integration:** Research, source notes, restore from trash,
  collection management and selection of existing project bibliography files.
- **New extension icon** for the extensions view.
