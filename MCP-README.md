# Zotero-MCP: Einrichtung in VS Code und Cursor

Der MCP ist ein lokaler Server. Die KI-Anwendung startet ihn mit Node.js.
Du musst ihn nicht zusätzlich im Terminal starten.

## Automatische Einrichtung und Serverdatei

Die installierte VSIX enthält den fertigen Server. Im Zotero-Zahnradmenü den
passenden **Set up … MCP connection**-Befehl für VS Code / Copilot, Codex,
Claude oder Cursor wählen. Die Erweiterung kopiert den Server automatisch nach
**`.zotero/mcp/server.cjs` im ausgewählten Schreibprojekt** und öffnet die
passende Client-Konfiguration. Du musst keine Serverdatei herunterladen oder auswählen.
Node.js 20+ bleibt zum Ausführen erforderlich; ein globales MCP-SDK ist nicht nötig.

Nach einem Update der Erweiterung denselben Einrichtungsbefehl erneut ausführen
und den MCP im KI-Client neu starten. Dadurch wird die Projektkopie auf die Version
aus der installierten Erweiterung gebracht. Aktivierung allein aktualisiert keine
Projektkopien. Geänderte Dateien werden unter `.zotero/backups/mcp-…/` gesichert.
Offene, ungespeicherte Änderungen an Client-Konfiguration oder Serverdatei zuerst speichern.

Für die manuelle Einrichtung oder den eigenständigen Betrieb ohne Erweiterung
liegt zusätzlich **[`mcp-latest.cjs`](mcp-latest.cjs)** im Repository. Diese Datei
enthält alle Laufzeitbibliotheken und kann in einen beliebigen Ordner kopiert werden.
Beim Entwickeln erzeugt `npm run compile` außerdem `dist/mcp/server.cjs` und
aktualisiert `mcp-latest.cjs`. Die folgenden manuellen Beispiele verwenden eine
separat abgelegte Kopie unter `/absoluter/pfad/mcp-latest.cjs`; den Pfad anpassen.

## Welche Angaben brauche ich?

| Feld | Wert für eine manuelle Einrichtung |
| --- | --- |
| Name | `zotero_latex_assistant` |
| Typ / Transport | **STDIO**, lokaler Befehlsserver |
| Command / Programm | `/usr/bin/node` |
| Args / Argumente | `["/absoluter/pfad/mcp-latest.cjs"]` |
| URL, Token, zusätzliche Umgebungsvariablen | Für diese Verbindung nicht erforderlich |

Falls der Dialog einen einzigen Startbefehl verlangt:

```sh
/usr/bin/node /absoluter/pfad/mcp-latest.cjs
```

Node.js 20+ ist nötig. Den Programmpfad bei Bedarf an die eigene Installation anpassen.
Für Bibliothekszugriff Zotero auf demselben Rechner starten und unter
**Einstellungen → Erweitert** die Kommunikation mit anderen Anwendungen erlauben.
Lokales Lesen braucht keinen Zotero-API-Key. Neue Kandidaten kann PubCheck auch
ohne laufendes Zotero prüfen.

## VS Code mit Copilot

Diese Einrichtung gilt für den **Copilot-Chat**. Für den Codex-Chat den nächsten
Abschnitt verwenden.

### Über die Zotero-Erweiterung

1. Das Schreibprojekt öffnen und **Zotero: Set up VS Code / Copilot MCP connection**
   in der Befehlspalette oder im Zotero-Zahnradmenü wählen.
2. Die Erweiterung legt den mitgelieferten Server unter `.zotero/mcp/server.cjs`
   im gewählten Projekt ab und trägt dessen absoluten Pfad ein.
3. Die Erweiterung öffnet die fertige **`.vscode/mcp.json`** im gewählten Projekt.
4. **MCP: List Servers → zotero_latex_assistant → Start / Restart** wählen
   und eine angezeigte Vertrauensabfrage bestätigen.
5. Zotero starten, im **Copilot-Chat den Agent-Modus** wählen und die
   Zotero-Werkzeuge aktivieren. Zum Prüfen schreiben:

   > Prüfe mit zotero_get_context die Verbindung und zeige mir meine Bibliotheken und Sammlungen.

Node.js 20+ muss installiert sein. Bei Bedarf unter `zoteroLatexAssistant.nodePath`
den vollständigen Node-Pfad setzen. Eine offene, ungespeicherte MCP-Konfiguration
und eine eventuell geöffnete Serverdatei zuerst speichern. Details zum [Konfigurationsverhalten](docs/MCP.md#vs-code--copilot-über-die-erweiterung-einrichten).

### Schritt für Schritt durch „MCP: Add Server“

1. **Strg+Umschalt+P** drücken, **MCP: Add Server** auswählen und **Enter** drücken.
2. Im Dialog **„Choose the type of MCP server to add“** die erste Zeile
   **„Command (stdio)“** auswählen und **Enter** drücken.
3. Im nächsten Feld für den Startbefehl **diese komplette Zeile** einfügen
   und mit **Enter** bestätigen:

   ```text
   /usr/bin/node /absoluter/pfad/mcp-latest.cjs
   ```

4. Wenn VS Code nach dem Servernamen bzw. der Server-ID fragt,
   **`zotero_latex_assistant`** eingeben und **Enter** drücken.
5. Als Speicherort die **globale bzw. Benutzerkonfiguration** wählen, damit der
   Server in allen Projekten verfügbar ist. Je nach VS-Code-Version heißt diese
   Auswahl beispielsweise **Copilot Global**, **Global** oder **User Settings**.
   Für die Beschränkung auf den geöffneten Ordner stattdessen **Workspace** wählen.
   Wenn sich die Konfigurationsdatei öffnet, sicherstellen, dass sie gespeichert ist.
6. Wieder **Strg+Umschalt+P → MCP: List Servers** aufrufen,
   **zotero_latex_assistant** auswählen und **Start / Start Server** wählen,
   sofern er noch nicht läuft. Eine angezeigte Vertrauensabfrage bestätigen.
7. **Zotero starten** und die lokale Kommunikation erlauben. Den **Copilot-Chat**
   öffnen, **Agent-Modus** wählen und die Zotero-Werkzeuge im Werkzeugmenü
   aktivieren, falls sie abgewählt sind. Dann schreiben:

   > Nutze den Zotero-MCP und zeige mir meine Bibliotheken und Sammlungen.

Wenn die KI die Bibliotheken auflistet, funktioniert die Verbindung. Scheitert
der Start, über **MCP: List Servers → zotero_latex_assistant → Show Output**
die Fehlermeldung öffnen.

### Alternative: Konfigurationsdatei selbst anlegen

Du kannst den Einrichtungsdialog auch durch die Datei `.vscode/mcp.json`
im Schreibprojekt ersetzen:

```json
{
  "servers": {
    "zotero_latex_assistant": {
      "type": "stdio",
      "command": "/usr/bin/node",
      "args": ["/absoluter/pfad/mcp-latest.cjs"]
    }
  }
}
```

Anschließend mit **Schritt 6 und 7 oben** fortfahren. Für eine manuelle Einrichtung
in allen Projekten **MCP: Open User Configuration** verwenden.

Aktuelle VS-Code-Versionen bieten auch `.mcp.json` mit `mcpServers` als bevorzugtes
portables Format an. Das oben gezeigte `.vscode/mcp.json` mit `servers` wird weiterhin
unterstützt. Bei vorhandenen Dateien andere Servereinträge erhalten.
[Offizielle VS-Code-Anleitung](https://code.visualstudio.com/docs/agent-customization/mcp-servers).

## VS Code mit der Codex-Erweiterung

Codex hat eigene MCP-Einstellungen. Unsere installierte Zotero-Erweiterung bietet
**Zotero: Set up Codex MCP connection** in der Befehlspalette und im Zahnradmenü
der Zotero-Seitenleiste. Der Befehl legt den mitgelieferten Server automatisch
unter `.zotero/mcp/server.cjs` ab und schreibt die Verbindung in die projektbezogene
`.codex/config.toml`. Dasselbe Ablageverhalten gilt für **Set up Claude MCP connection**,
**Set up Cursor MCP connection** und **Set up VS Code / Copilot MCP connection**.
Für Claude wird `.mcp.json`, für Cursor `.cursor/mcp.json` und für Copilot
`.vscode/mcp.json` verwendet. Alle vier Konfigurationen erhalten den absoluten
Projektpfad als `--project`-Argument. Bei einem Konflikt mit einer fremden
Serverkonfiguration werden weder diese noch die Projektkopie überschrieben.

Für die manuelle, projektübergreifende Einrichtung folgenden Abschnitt in
`/home/finn/.codex/config.toml` ergänzen bzw. einen gleichnamigen Abschnitt aktualisieren:

```toml
[mcp_servers.zotero_latex_assistant]
command = "/usr/bin/node"
args = ["/absoluter/pfad/mcp-latest.cjs"]
startup_timeout_sec = 20
tool_timeout_sec = 120
```

Danach die Codex-Erweiterung neu starten. Aktuelle Versionen bieten auch
**Zahnrad → MCP servers → Add server** für die Angaben aus der Tabelle.
Die Copilot-Konfiguration allein richtet Codex nicht ein.
[OpenAI Docs zur Codex-MCP-Einrichtung](https://developers.openai.com/codex/mcp).

## Cursor

### Über die Zotero-Erweiterung

1. Das Schreibprojekt in Cursor öffnen und die Zotero-Erweiterung installieren.
2. **Strg+Umschalt+P → Zotero: Set up Cursor MCP connection** aufrufen.
   Alternativ im Zahnradmenü der Zotero-Seitenleiste auswählen.
3. Die Erweiterung kopiert den mitgelieferten Server automatisch nach
   `.zotero/mcp/server.cjs` in diesem Projekt.
4. Sie schreibt `.cursor/mcp.json` **in diesem Projekt**
   und öffnet die fertige Konfiguration. Andere Server bleiben erhalten.
5. Den Server in Cursors MCP-Einstellungen aktivieren bzw. neu starten und im
   lokalen Agent-Chat die Verbindung wie unten beschrieben testen.

Die Verbindung enthält den absoluten Pfad der Projektkopie des Servers und den
absoluten Pfad des gewählten Schreibprojekts. Keine globale Cursor-Konfiguration
wird verändert. Ungespeicherte Änderungen an MCP-Konfiguration oder Serverdatei
zuerst speichern. Nach Erweiterungsupdates erneut einrichten und den MCP neu starten.

### Manuelle Einrichtung ohne Erweiterungsbefehl

Die MCP-Verwaltung unter **Customize / MCP** öffnen und den Server als lokalen
**STDIO-/Command-Server** mit den Angaben aus der Tabelle hinzufügen.
Wenn Cursor eine Konfigurationsdatei öffnet, folgenden Eintrag verwenden.
Für alle Projekte: `/home/finn/.cursor/mcp.json`.
Für ein einzelnes Projekt: `.cursor/mcp.json` innerhalb des Projekts.

```json
{
  "mcpServers": {
    "zotero_latex_assistant": {
      "type": "stdio",
      "command": "/usr/bin/node",
      "args": ["/absoluter/pfad/mcp-latest.cjs"]
    }
  }
}
```

Bei vorhandener Konfiguration nur den Servereintrag ergänzen. Server aktivieren
bzw. Cursor neu starten und im **lokalen Agent-Chat** verwenden.
**Cursor verwendet `mcpServers`; die VS-Code-Datei oben verwendet `servers`.**
`http://localhost:23119/api/` ist die Zotero-Schnittstelle und gehört nicht in
das MCP-URL-Feld. Unser Server braucht den lokalen Startbefehl.
[Offizielle Cursor-Anleitung](https://cursor.com/docs/mcp).

## Test und erste Nutzung

Im jeweiligen KI-Chat schreiben:

> Prüfe mit zotero_get_context den Zotero-MCP und zeige mir meine Bibliotheken und Sammlungen.

Danach beispielsweise:

> Nutze meine Sammlung Bachelorarbeit und recherchiere Quellen zum Thema X. Prüfe neue Kandidaten mit PubCheck vor dem Import. Stelle widersprüchliche und ungeklärte Quellen mit Begründung zurück.

> Prüfe das Literaturverzeichnis meines LaTeX-Projekts. Rufe den Volltext der Arbeiten zu Frage X ab und nenne für jeden Beleg die Seite oder den Abschnitt.

Der [Recherche-Workflow](docs/RESEARCH_WORKFLOW.md) beschreibt die Reihenfolge
für OpenAlex, Crossref und PubCheck sowie den Volltextabruf. Ein
`OPENALEX_API_KEY` in der Umgebung des Servers schaltet zusätzlich OpenAlex-PDF
und -XML frei.

Für die Literaturdatei:

> Verwende den geöffneten Schreibprojektordner, prüfe seine Zotero-Konfiguration und ergänze diese Quellen in der vorhandenen .bib. Verwende den nativen Zotero-Export, falls Better BibTeX fehlt.

Die manuellen Beispiele starten den MCP ohne feste Projektbindung. Die Einrichtung
über die Erweiterung bindet ihn dagegen mit `--project` an das gewählte Projekt. Die KI kann den
Schreibprojektordner bei Projektwerkzeugen als `projectPath` mitgeben. Alternativ
`"--project"` und den **absoluten vorhandenen Schreibprojektpfad** als weitere
Argumente ergänzen. Der Serverpfad ist unabhängig vom Schreibprojektordner.

## Wenn es nicht klappt

- **Datei nicht gefunden:** bei Einrichtung über die Erweiterung den passenden
  **Set up … MCP connection**-Befehl erneut ausführen. Bei manueller Einrichtung
  den vollständigen Serverpfad prüfen.
- **Kein MCP-Befehl:** eine aktuelle VS-Code-Version und einen aktiven KI-Chat
  verwenden; bei Codex dessen eigene MCP-Einstellungen öffnen.
- **Zotero nicht erreichbar:** Zotero starten und die lokale Kommunikation erlauben.
- **Neue Werkzeuge fehlen:** nach einem Erweiterungsupdate erneut einrichten und
  den MCP neu starten; in VS Code gegebenenfalls
  **MCP: Reset Cached Tools** verwenden.
- **Im Terminal erscheint nichts:** der stdio-Server wartet auf die KI-Anwendung;
  die Verbindung im KI-Chat testen.

Mehr Details: [MCP-Werkzeuge](docs/MCP.md) · [Rechercheablauf](docs/RESEARCH_WORKFLOW.md).
