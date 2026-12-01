# Implementierte MCP-Werkzeuge

Der eigenständige stdio-Einstieg `mcp/server.ts` registriert 38 Werkzeuge (37 Zotero, 1 TikZ) über
das offizielle TypeScript-SDK 2.3.1. Die Zotero-Geschäftslogik liegt in
`src/zotero/projectService.ts`; sie importiert keine VS-Code-API.

| Werkzeug | Zweck |
| --- | --- |
| `tikz_render` | TikZ lokal kompilieren, `figures/` automatisch anlegen, editierbare `.tikz` speichern und PDF sowie direkte PNG-Vorschau zurückgeben; unabhängig von Zotero |
| `zotero_get_context` | Eigenständigen Betrieb oder explizites Projekt, gespeicherte Einstellungen und vorhandene `.bib`-Kandidaten prüfen |
| `zotero_add_to_bibliography` | Ausgewählte Quellen in eine vorhandene Projekt-.bib übernehmen, ohne `.tex` zu benötigen oder zu ändern |
| `zotero_list_libraries` | Bibliotheken für die Projekteinstellung anzeigen |
| `zotero_list_collections` | Sammlungen der konfigurierten Bibliothek anzeigen |
| `zotero_get_collection` | Sammlung, Version, Unter-Sammlungen und Löschsperre prüfen |
| `zotero_create_collection` | Sammlung oder Unter-Sammlung mit stabiler Anfrage-ID anlegen |
| `zotero_set_project_collection` | Ohne Projekt die Zotero-Auswahl speichern; mit Projekt Konfiguration anlegen bzw. Sammlung mit gesicherter Literatur-/Zitationsbereinigung wechseln |
| `zotero_delete_collection` | Nicht zugeordnete Sammlung versionsgeschützt löschen; zugeordnete Sammlung und ihre Vorfahren bleiben gesperrt |
| `zotero_get_selected_collection` | Projektbindung und Schreibbereitschaft prüfen |
| `zotero_set_project_bib_file` | Vorhandene Projekt-.bib erkennen bzw. nach Auswahl eines zurückgegebenen Kandidaten ausdrücklich setzen; ohne Treffer nichts ändern |
| `zotero_search` | Bibliografische Quellen im ausgewählten Scope durchsuchen |
| `zotero_research` | Zotero und Projekt-.bib durchsuchen, extern OpenAlex mit Crossref-Fallback |
| `zotero_check_reference` | Titel, Autoren und Jahr mit Crossref und OpenAlex abgleichen |
| `zotero_check_bibliography` | PubCheck und Einzelprüfung für Projekt-.bib oder BibTeX, bei Ausfall LaTeX-Zitierschlüssel abgleichen |
| `zotero_get_citations` | OpenAlex-Zähler und zitierende Arbeiten, verfügbarer Crossref-Zähler im Fallback |
| `zotero_get_fulltext` | Öffentliche Volltexte über OpenAlex, DOI-Publikationsseite und Archive suchen. Ohne DOI Crossref nach Titel und Erstautor abfragen. |
| `zotero_check_sources` | Metadaten und Rückzugswarnungen bei PubCheck prüfen; Crossref-Zitationszahl über DOI oder eindeutige ISBN-/Buch-/Kapitelzuordnung abrufen |
| `zotero_check_candidate` | Neue, noch nicht in Zotero gespeicherte Quelle mit derselben PubCheck-/Zitationsprüfung prüfen; ohne Zotero, Projekt oder Dateischreiben |
| `zotero_sync_bibliography` | Nur fehlende, ausdrücklich zitierte Quellen aus gespeicherten LaTeX-Dateien automatisch in die .bib übernehmen |
| `zotero_list_notes` | Notizschlüssel, Elternquelle und Versionen auflisten |
| `zotero_get_note` | Vollständigen gespeicherten HTML-Inhalt einer Quellennotiz lesen |
| `zotero_create_note` | Zusammenfassung oder eigene Gedanken mit stabiler Anfrage-ID bei einer Quelle speichern |
| `zotero_update_note` | Inhalt einer eindeutig ausgewählten Notiz versionsgeschützt ersetzen |
| `zotero_list_trash` | Wiederherstellbare Quellen im Projektscope mit Versionen und Sammlungen auflisten |
| `zotero_restore_item` | Eindeutig ausgewählte Quelle aus dem Papierkorb wiederherstellen und Zustand verifizieren |
| `zotero_get_metadata` | Eindeutige Quelle, Version, Sammlungen und Zitationswarnungen lesen |
| `zotero_get_item_schema` | Zulässige Felder, Erstellerrollen und Empfehlungen je Quellentyp aus der lokalen Zotero-Version lesen |
| `zotero_validate_metadata` | Feldstruktur prüfen und fehlende empfohlene Angaben melden; nur Typ und Titel sind Pflicht |
| `zotero_lookup_identifier` | DOI über Crossref, DataCite und OpenAlex als Metadatenvorschau auflösen. ISBN-Abfragen nutzen Open Library. |
| `zotero_import_identifier` | DOI-/ISBN-Quelle mit festem Zitierschlüssel und Herkunftsnachweis in die ausgewählte Sammlung aufnehmen |
| `zotero_check_duplicates` | Normalisierte DOI und bibliografische Übereinstimmungen prüfen |
| `zotero_create_item` | Validierte Quelle mit festem Zitierschlüssel, automatischer Sammlung und stabiler Anfrage-ID anlegen |
| `zotero_update_item` | Teilweise Metadatenänderungen validieren, versionsgeschützt schreiben und rücklesen |
| `zotero_list_attachments` | Anhänge einer Quelle im Projektscope ohne Dateizugriff auflisten |
| `zotero_attach_pdf` | Lokale PDF als gespeicherte Kopie anhängen, identische gespeicherte PDFs wiederverwenden und Dateibytes verifizieren |
| `zotero_get_attachment` | Einen PDF- oder Markdown-Anhang lesen; optional PDF-Bytes oder Markdown-Text mitliefern |
| `zotero_get_source_content` | Vorhandenes Markdown einer Quelle bevorzugt lesen; andernfalls PDF |
| `zotero_configure_ocr` | Markdown-Aktivierung und Modellwahl im Projekt speichern; nur auf ausdrücklichen Auftrag lokal installieren |
| `zotero_convert_pdf_to_markdown` | Gespeichertes PDF mit dem ausgewählten Projektmodell in einen zusätzlichen Markdown-Anhang umwandeln |
| `zotero_delete_item` | Quelle versionsgeschützt in den wiederherstellbaren Papierkorb verschieben |

Schemas, Annotationen und Beschreibungen stehen direkt an den Registrierungen.
Ohne `--project` arbeitet der Server eigenständig mit Zotero. Projektwerkzeuge
akzeptieren optional einen ausdrücklich gewählten absoluten `projectPath` je
Aufruf; ein mit `--project` fest gebundener Server erlaubt keinen anderen Ordner.
`zotero_get_context` prüft vor der Einrichtung; `zotero_set_project_collection`
legt fehlende Einstellungen selbst an. Ohne vorhandene `.bib` wird keine erzeugt.
Ergebnisse haben `ok` und `result` bzw. `error`, ergänzt um MCP-Textinhalt.
`tikz_render` ergänzt bei Erfolg einen MCP-Bildblock; seine Registrierung steht
in `mcp/tikz.ts`, die lokale Kompilierung in `src/tikz/renderer.ts`.
Voraussetzungen und Dateiverhalten: [TikZ im Projekt](../../docs/MCP.md#tikz-grafiken-im-latex-projekt).
Schreiben in Zotero braucht eine ausdrückliche Benutzeranweisung oder Zustimmung zum
Vorschlag, konfigurierte Bibliothek, ausgewählte Sammlung, Server-ID und Zotero-Freigabe.
Der Bib-Abgleich schreibt ausschließlich Projektdateien; ein Auftrag zum Schreiben
mit Zitationen umfasst deren automatische Übernahme. Er braucht keine Zotero-Schreibfreigabe.
Auch die Projektzuordnung schreibt ausschließlich Projektdateien. Für das Löschen
einer Sammlung muss zuerst erfolgreich von ihr weg gewechselt werden. Die Löschung
entfernt keine Quellen; Unter-Sammlungen benötigen einen ausdrücklichen Auftrag.
Der eigenständige Prozess speichert Zugangsschlüssel nur sitzungsbezogen im Speicher.

Einrichtung für Codex und Claude, Metadatenschema, Wiederholungsverhalten,
Papierkorbprüfung und Prüfgrenzen: [MCP-Dokumentation](../../docs/MCP.md).
Das Lesen vorhandener Anhänge löst keine OCR aus. `zotero_get_source_content`
bevorzugt Markdown und fällt bei dessen Abwesenheit auf PDF zurück.
`zotero_get_attachment` unterstützt einen ausdrücklich gewählten Markdown- oder
PDF-Anhang. Die optionale Projekt-OCR wird separat aktiviert und installiert;
`zotero_attach_pdf` erzeugt dann nach dem PDF-Import zusätzlich Markdown.
`includeContent=false` (Standard) liefert den geprüften lokalen Pfad; `true` ergänzt
Markdown-Text oder eine eingebettete `application/pdf`-Ressource. Die Lesefähigkeit hängt vom MCP-Client
bzw. seinem Datei-/PDF-Werkzeug ab. PDF-Anhängen ist über `zotero_attach_pdf`
implementiert; Editorwerkzeuge sind noch nicht implementiert. Identifier-Recherche und
der wissenschaftliche Ablauf sind über `zotero_research` und die DOI-/ISBN-Werkzeuge
verfügbar; sie laden keine PDFs herunter.
