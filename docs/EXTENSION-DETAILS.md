# Zotero LaTeX Assistant

**Your Zotero references, right in your LaTeX project.**

Select sources, manage your bibliography and cite as you write, directly in
VS Code, connected to Zotero on your computer.

## Features

- **Browse references:** Open your personal library, groups and collections
  in the Zotero sidebar; filter by title, author, year or DOI.
- **Import sources:** Sync your selection with the project bibliography
  and update metadata from Zotero when needed.
- **Cite as you write:** Insert citations at the cursor, with optional page
  numbers and prefixes. Missing entries are imported into the `.bib` file.
- **Set up BibLaTeX:** Choose a library, bibliography file and locally
  installed citation style. Saved citation keys remain stable.
- **Find publications:** Search Crossref by DOI or title and view the
  bibliographic details.

```latex
\parencite[see][14–16]{Mueller2024}
```

## Requirements

| For Zotero and LaTeX | Additional requirements for optional AI integration |
| --- | --- |
| VS Code 1.95 or later and Zotero Desktop | Node.js 20 or later and an AI client with MCP support |
| TeX with BibLaTeX, Biber and `kpsewhich` | Zotero 10 or later for write access |
| Better BibTeX for the default exporter; Zotero's native exporter is also available | For TikZ: TeX with `pgf` and Poppler (`pdftoppm`) |

[LaTeX Workshop](https://marketplace.visualstudio.com/items?itemName=James-Yu.latex-workshop)
is recommended for building your LaTeX documents and previewing PDFs.

## Quick start

1. **Start Zotero.** Under **Settings → Advanced**, allow other applications
   on this computer to communicate with Zotero.
2. **Open your LaTeX project folder** and click the Zotero book icon in the
   activity bar on the left.
3. Use the gear menu to choose **Set library**, **Set .bib file** and
   **Change BibLaTeX citation style**.
4. Open a library or collection, check the sources you want and select
   **Update project .bib**.
5. Place the cursor in your LaTeX document and use **Right-click → Cite …**
   to insert a citation.

Unchecking sources and then updating removes those sources and their
citations from the project. Save any open changes first. Affected files
are backed up.

<details>
<summary><strong>Install Better BibTeX</strong></summary>

1. Download the appropriate `.xpi` file from the
   [Better BibTeX releases](https://github.com/retorquere/zotero-better-bibtex/releases/latest).
2. In Zotero, open **Tools → Plugins** and choose
   **Install Plugin From File …** from the gear menu.
3. Select the file and restart Zotero if prompted.

Alternatively, choose **Use Zotero export** during import to use Zotero's
native BibLaTeX exporter for this project.

</details>

## AI assistance · optional

The local MCP server connects VS Code / Copilot, Codex, Claude or Cursor
to your Zotero library. The agent can research sources, check references,
edit notes and receive PDF attachments. It can also render TikZ figures
in your project and return previews.

1. Choose the appropriate **Set up … MCP connection** command from the Zotero gear menu.
2. The extension copies its bundled server to `.zotero/mcp/server.cjs` in the
   selected project and opens the client configuration. No separate download
   or file selection is needed.
3. Start the server in your chosen AI client and check the connection:

   > Use the Zotero MCP server to show my libraries and collections.

After updating the extension, run the same setup command again and restart the
MCP server in your AI client. Setup refreshes the project copy and backs up changed
files under `.zotero/backups/mcp-…/`. Save any open changes to the server file
or client configuration first. Node.js 20 or later is required.

Research alone does not import sources. Changes to Zotero require an
explicit instruction and local write permission. Checking bibliographic
details does not verify scientific claims.

## PDF-to-Markdown · optional

Choose **PDF only** or an OCR model when setting up the project. Your choice
is saved in `.zotero/config.json`. You can change it later under the Zotero
gear menu's **PDF-to-Markdown / OCR models** entry.

- **OCRia-nano-1:** about 60–75 MB for models and ONNX Runtime, plus LiteParse
  and the isolated Python environment. Its separate model license permits
  personal and research use, with restrictions on commercial and competing products.
- **Granite Docling V2 500M:** about 1.15 GB of model weights, plus Docling,
  PyTorch and the isolated Python environment. Model license: Apache 2.0.

Installation requires Python 3.11 or later. Set `zoteroLatexAssistant.ocrPythonPath`
if Python is not found. Each model's runtime, weights and caches stay inside
the project's `.zotero/ocr/` folder. Models are downloaded only after you select
and confirm installation. Without an installed model, imports remain PDF-only.

When enabled and installed, OCR adds a Markdown attachment beside the original
PDF in Zotero. The MCP prefers existing Markdown when reading sources, even
if OCR is later disabled. Check quotations and page numbers against the PDF.
OCR failure leaves the successfully imported PDF available.

## Help

| Problem | Next step |
| --- | --- |
| Cannot connect to Zotero | Start Zotero, allow local communication and run **Zotero: Check connection**. |
| A citation style is missing | Check that BibLaTeX and the desired style are installed. Set `zoteroLatexAssistant.kpsewhichPath` in settings if needed. |
| A file cannot be changed | Save any open changes and try again. |
| You need the error message | Open **View → Output → Zotero LaTeX Assistant**. |

## License

[MIT License](https://opensource.org/license/mit) · Copyright © 2026 Finn Plaßmeier.

The project's code and documentation may be used, modified and distributed
under the terms of the MIT License.
