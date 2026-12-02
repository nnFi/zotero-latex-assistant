# Zotero LaTeX Assistant

**Your Zotero references, right inside your LaTeX project.**
Select sources in VS Code, add them to your project bibliography, and cite them
as you write. Zotero runs locally on your computer.

**Set up MCP:** [Quick start for VS Code and Cursor](MCP-README.md) –
Automatically copy the server file into your project and connect your AI client.

## Features

| Feature | What you can do |
| --- | --- |
| **Browse libraries** | Open your personal library, groups, and collections in the Zotero sidebar. |
| **Select sources** | Filter by title, author, year, or DOI and use checkboxes to add sources to your `.bib` file. |
| **Cite as you write** | Insert citations at the cursor, optionally with page numbers and a prefix such as “cf.”. Missing sources are imported automatically. |
| **Set up your bibliography** | Choose a library, a `.bib` file, and a locally installed BibLaTeX style independently. |
| **Update reference metadata** | Explicitly apply changes from Zotero to your project bibliography while keeping citation keys stable. |
| **Search by DOI or title** | Find publications through Crossref, inspect their metadata, and copy the DOI. |
| **Work with AI · optional** | Connect VS Code / Copilot, Codex, Claude, or Cursor through the local MCP server for research, source notes, and PDF access. |
| **Create TikZ graphics with AI** | Have your AI chat describe a reference image and check the generated TikZ code with `tikz_render`. The MCP server creates `figures/` automatically and returns a PDF and PNG preview. |

Edit sources and attachments in Zotero as usual. **Open in Zotero** opens the
corresponding item from the source list.

For TikZ, you need a local TeX installation with the `pgf` package and Poppler's
`pdftoppm`. Named fonts use LuaLaTeX or XeLaTeX with `fontspec`.
An explicitly supplied font takes precedence; otherwise, the MCP server reads
the font settings from the main LaTeX file. The AI application interprets the
reference image; the MCP server renders the code and saves it as
`figures/<name>.tikz` in the explicitly selected LaTeX project. An `input/`
folder is not required: use `\input{figures/workflow.tikz}` to include the file.
[Usage, requirements, and file handling](docs/MCP.md#tikz-grafiken-im-latex-projekt).

### What a citation looks like

Use **Cite …** to select a source and optionally add page numbers and a prefix.
For example, the extension inserts:

```latex
\parencite[cf.][14–16]{Mueller2024}
```

Choose the command for new citations in the gear menu under
**Change citation command**:

| Command | Usage |
| --- | --- |
| `\parencite{source}` | Parenthetical citation, e.g. (Müller, 2024). |
| `\textcite{source}` | Author as part of the sentence, e.g. Müller (2024). |
| `\autocite{source}` | Formatting follows your document's `autocite` setting, such as parentheses or a footnote. |

The **citation style** controls formatting; the **citation command** controls
how the citation fits into your text. The examples above use an author–year
style.

---

## Installation

### Complete list of required software

| Component | When do you need it? |
| --- | --- |
| **Up-to-date VS Code** | Required for the extension, which needs at least version 1.95. Use a current VS Code release for compatibility with other extensions. |
| **Zotero Desktop** | Required for your references and the local connection. AI write access requires Zotero 10 or later. |
| **Zotero LaTeX Assistant** | This VS Code extension, installed from the `.vsix` file. |
| **TeX distribution** | Required to build your LaTeX PDFs, for example TeX Live on Linux/Windows or MacTeX on macOS. |
| **BibLaTeX and Biber** | The LaTeX package and bibliography processor, installed through your TeX distribution or package manager. |
| **`kpsewhich`** | Part of the TeX distribution; the extension uses it to find installed citation styles. |
| **LaTeX Workshop and `latexmk`** | Recommended for building and previewing PDFs in VS Code. LaTeX Workshop is a VS Code extension; `latexmk` is part of the TeX installation. |
| **Better BibTeX for Zotero** | An additional Zotero plugin used by the default exporter. It is **not included with Zotero**. You can use Zotero's native exporter instead. |
| **Node.js and an MCP-compatible AI client** | Only needed for optional AI integration: Node.js 20 or later, preferably a current LTS release for a new installation, plus a client such as Codex, Claude Code, or Cursor. |

### Install TeX and the LaTeX tools

- **Fedora:** The following packages cover a basic LaTeX installation,
  BibLaTeX, Biber, `kpsewhich`, and `latexmk`:

  ```sh
  sudo dnf install texlive-scheme-basic texlive-biblatex texlive-kpathsea biber latexmk
  ```

- **Other Linux distributions / Windows:** [Install TeX Live](https://tug.org/texlive/quickinstall.html).
- **macOS:** [Install MacTeX](https://www.tug.org/mactex/).

**Windows with MiKTeX:** If you use MiKTeX instead of TeX Live, also install
[Strawberry Perl](https://strawberryperl.com/). MiKTeX does not include Perl,
which `latexmk` needs for the usual PDF build with LaTeX Workshop.
After installation, restart VS Code completely and check `perl --version` and
`latexmk -v` in the VS Code terminal.
[LaTeX Workshop installation notes](https://github.com/James-Yu/LaTeX-Workshop/wiki/Install).

Additional fonts, language packages, or style packages depend on your document
template. After installation, the programs must be available in the VS Code
terminal. Restart VS Code if needed. Check with:

```sh
pdflatex --version
biber --version
latexmk -v
kpsewhich biblatex.sty
kpsewhich authoryear.bbx
kpsewhich authoryear.cbx
```

The first three commands should print version information; the last three
should print file paths. For a different citation style, its `.bbx` and `.cbx`
files must be installed. [TeX Live basic package for Fedora](https://packages.fedoraproject.org/pkgs/texlive/texlive-scheme-basic/).

### If no citation styles appear

The extension normally finds installed BibLaTeX styles automatically.
On macOS, it also tries `/Library/TeX/texbin/kpsewhich` if the default
`kpsewhich` command cannot be found. An explicitly configured executable path
takes precedence. This detection applies to the citation style picker; LaTeX
Workshop must also be able to access the TeX programs to build PDFs.
Select a style under **Zotero gear menu → Change BibLaTeX citation style**.
You only need to configure a TeX executable path if automatic detection fails.

1. Run `kpsewhich biblatex.sty` in the VS Code terminal. If the command prints
   a file path, BibLaTeX is available in that terminal. Both files for a style
   must also be present, such as `authoryear.bbx` and `authoryear.cbx` from the
   checks above.
2. If the command is not found, check the TeX installation and its executable
   search path; restart VS Code completely after installation.
3. If the extension still cannot find the program, open VS Code **Settings**
   and search for **`zoteroLatexAssistant.kpsewhichPath`**. Enter the full path
   to the executable:
   - **macOS with MacTeX:** usually `/Library/TeX/texbin/kpsewhich`;
     automatic detection already tries this default path.
   - **Windows:** select `kpsewhich.exe` in your TeX installation's program
     folder or copy its full path.
   - **Linux:** use the full executable path, for example
     `/usr/bin/kpsewhich`.
4. Open the citation style picker again. If only a specific style is missing,
   install its BibLaTeX package through your TeX distribution.

If the terminal already finds the program, `command -v kpsewhich` on Linux/macOS
or `(Get-Command kpsewhich.exe).Source` in Windows PowerShell returns its full
path. Enter the path in the setting without additional quotation marks.
[MacTeX executable path](https://www.tug.org/mactex/multipletexdistributions.html).

### Set up Zotero and Better BibTeX

1. Install and start Zotero Desktop. Under **Settings → Advanced**, allow
   communication with other applications on this computer.
   Zotero must be running while you use the extension.
2. On the [Better BibTeX download page](https://github.com/retorquere/zotero-better-bibtex/releases/latest),
   download the **`zotero-better-bibtex-….xpi`** file matching your Zotero
   version from **Assets**. In Firefox, use **Right-click → Save Link As …**.
3. In **Zotero → Tools → Plugins**, click the **gear icon** in the top right
   and choose **Install Plugin From File …**.
4. Select the downloaded `.xpi` file, confirm the installation, and restart
   Zotero if prompted.
5. Check that **Better BibTeX** is enabled in the plugin list.

[Official Better BibTeX instructions](https://retorque.re/zotero-better-bibtex/installation/)
and [Zotero local API setting](https://www.zotero.org/support/dev/web_api/v3/local_api).

Without Better BibTeX, you can select **Use Zotero export** when importing or
citing for the first time. This makes the project use Zotero's native exporter.
You do not need an API key for local read access.

### Install the VS Code extensions

1. Open the Extensions view in VS Code (**Ctrl+Shift+X**).
   From **… → Install from VSIX…**, select
   `zotero-latex-assistant-latest.vsix`. This file always contains the current
   installable version in the repository.
   The current standalone MCP server is also available as `mcp-latest.cjs`
   in the repository and is updated by `npm run package`.
   For setup through the extension, the VSIX is sufficient: it includes the server.
2. In the Extensions view, install **LaTeX Workshop** by **James Yu** if you
   want to build LaTeX files and view PDFs in VS Code.
3. Open your LaTeX project folder in VS Code and click the **Zotero book icon**
   on the left.

[LaTeX Workshop installation instructions](https://github.com/James-Yu/LaTeX-Workshop/wiki/Install).

### For AI integration only: Node.js and an AI client

1. Install a current LTS release of [Node.js](https://nodejs.org/en/download).
   The bundled MCP server requires at least Node.js 20.
   Running `node --version` in the terminal must show a supported version.
2. Install your preferred MCP-compatible AI client, or set up its extension
   and account access. **One client is enough**; you do not need Codex, Claude,
   and Cursor together.
3. In the Zotero gear menu, choose the appropriate **Set up … MCP connection**
   command. The extension automatically places the bundled server at
   `.zotero/mcp/server.cjs` in the selected project and configures the client.
   [Full MCP setup guide](MCP-README.md).

To use the prebuilt VSIX, you do not need to run `npm install` or install
Python, OCR software, or a separate PDF extractor. Only the optional
PDF-to-Markdown feature requires Python 3.11+. Under **PDF-to-Markdown / OCR models**
in the Zotero gear menu, you can review model options and download sizes and
install a model locally in your project under `.zotero/ocr/`. Activation and
model selection are stored in `.zotero/config.json`.
[Setup and MCP behavior](docs/MCP.md#project-local-pdf-to-markdown).

### Set up a project in three steps

Open the **gear menu** in the Zotero sidebar and choose:

1. **Set library** → connect your library or a collection.
2. **Set .bib file** → select an existing file or specify a new project path,
   e.g. `literatur.bib`.
3. **Change BibLaTeX citation style** → select an installed style,
   e.g. `authoryear` or `numeric`, if available.

You can configure these settings in any order. The extension saves them for
your project and, for complete main LaTeX documents, adds missing BibLaTeX
setup commands and the command that prints the bibliography. Save any open
file changes before setup.

Local file paths work on Windows, macOS, and Linux: select the `.bib` file
within your project. MCP setup automatically copies the bundled server to
`.zotero/mcp/server.cjs`. For PDF attachments, the MCP server uses the local
storage location reported by Zotero. The PDF must be available and readable
on this computer; the server does not search the entire disk for files.

---

## Everyday use

### Add sources to the bibliography

1. Click a library or collection in the sidebar.
2. **Check** the sources you want in the list.
3. Choose **Update project .bib** to apply your selection.

Sources already included are checked. The text filter only changes what is
displayed; the full selection from the open list is applied.

> **When unchecking sources:** After **Update project .bib**, unchecked sources
> are removed from the project bibliography, and their citations are removed
> from the LaTeX files. Save open changes first. The extension backs up affected
> files under `.zotero/backups/`.

### Cite as you write

1. Open a saved `.tex` file in the project and place the cursor.
2. Choose **Right-click → Cite …** and search for the source.
3. Optionally enter a page number or locator, followed by a prefix.
   Press **Enter** at either prompt to leave it blank.

Alternatively, open the search with **Zotero: Cite …** in the Command Palette.
If the source is missing from your `.bib` file, it is added when you cite it.

### Apply changes from Zotero

- **Refresh list** reloads sources and attachment indicators.
- **Zotero: Update .bib manually** applies the latest metadata from Zotero for
  linked sources. Simply synchronizing checkboxes preserves existing BibTeX
  fields and manual additions.
- **Open in Zotero** opens a source for editing in Zotero.

### Set up AI assistance · optional

In the gear menu, choose the appropriate **Set up … MCP connection** command
for VS Code / Copilot, Codex, Claude, or Cursor. The extension copies the server
from the installed VSIX to `.zotero/mcp/server.cjs` in the selected project and
adds its path to the appropriate client configuration. No separate download
or file picker is needed. **Node.js 20 or later** is required.

After updating the extension, run the same setup command again and restart
the MCP server in your client. This updates the project copy.
Existing modified files are backed up under `.zotero/backups/mcp-…/`; save any
unsaved changes to the server file or client configuration first.

For Copilot: start the `zotero_latex_assistant` server through **MCP: List Servers**,
select **Agent mode** in chat, and enable the Zotero tools.
[Step-by-step guide](MCP-README.md#vs-code-mit-copilot).

The agent can research sources, edit notes, import references by DOI or ISBN,
and receive PDFs. MCP research uses OpenAlex with Crossref as a fallback.
The agent can check individual references and bibliographies, retrieve citation
data, and find publicly available full texts through OpenAlex, publication
pages, and repositories. With `zotero_check_sources`, it checks Zotero sources
through PubCheck for matching bibliographic details and retraction warnings,
and separately retrieves citation counts from Crossref using a DOI or an
unambiguous ISBN match. This checks bibliographic information, not scientific
claims; missing citation counts are reported as unknown.
`zotero_check_candidate` provides the same checks for researched sources before
import, even when Zotero is not running. This lets the AI identify conflicting
information before importing a source.
[Research and full text](docs/RESEARCH_WORKFLOW.md) ·
[Setup, permissions, and examples](docs/MCP.md#voraussetzungen-und-einrichtung).

The MCP server can also run **standalone with Zotero**, without VS Code or a
LaTeX project. When a writing project is specified, it checks the settings,
can save the Zotero library or collection selection itself, and can add
selected sources to an existing `.bib` file. No `.tex` file is required.
[Standalone MCP and optional bibliography import](docs/MCP.md#zotero-eigenständig-und-optional-mit-schreibprojekt).

## Help

| Problem | Next step |
| --- | --- |
| **Zotero cannot be reached** | Start Zotero, allow the local API, and run **Zotero: Check connection**. |
| **Import requires Better BibTeX** | Enable the plugin or select **Use Zotero export** when the option is offered. |
| **No citation styles appear** | [Check your TeX installation and configure the executable path if needed](#if-no-citation-styles-appear). |
| **A file cannot be modified** | Save open changes and try again. |
| **You need the error message** | Open **View → Output → Zotero LaTeX Assistant**. |

All Zotero commands are available in the Command Palette (**Ctrl+Shift+P**).

**More details:** [Technical reference](docs/REFERENZ.md) ·
[MCP with Codex and Claude](docs/MCP.md) ·
[Getting started with development](docs/REFERENZ.md#entwicklung-starten)

---

## License

The project's own code and documentation are licensed under the **MIT License**
(see [LICENSE](LICENSE), Copyright © 2026 Finn Plaßmeier).
Bundled libraries and incorporated locale data retain their respective
licenses. The CSL locale data are licensed under **CC BY-SA 3.0**.
Full license texts and attribution details are available in
[Third-party notices](THIRD-PARTY-NOTICES.md).

These files are included in the VSIX when packaging. Full license texts are
also embedded directly in the JavaScript bundles so they are preserved when
`mcp-latest.cjs` is distributed on its own.

## Version history

See the [Changelog](CHANGELOG.md) for changes in each version.
