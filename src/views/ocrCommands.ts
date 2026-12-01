import type * as Vscode from "vscode";
import { CONFIG_FILE, readProjectConfig } from "../config/project";
import { installOcr, ocrStatus, saveOcrSettings } from "../ocr/runtime";
import { OCR_MODELS } from "../ocr/models";
import type { ProjectController } from "./projectCommands";

export async function chooseProjectOcr(projects: ProjectController, folder: Vscode.WorkspaceFolder, api: typeof Vscode, initial = false): Promise<void> {
  const vscode = api;
  const root = folder.uri.fsPath;
  const saved = await readProjectConfig(root);
  if (initial && (!saved || saved.ocr !== undefined)) return;
  const state = await ocrStatus(root);
  const choice = await vscode.window.showQuickPick([
    { label: "PDF only", description: state.enabled ? "Disable automatic Markdown generation" : "No OCR installation or model download", model: null },
    ...OCR_MODELS.map((entry) => ({ label: entry.label, description: `${state.enabled && state.selectedModel === entry.id ? "Selected · " : ""}${state.installed.includes(entry.id) ? "Installed in this project" : "Install in this project"}`,
      detail: `Download: ${entry.download}`, model: entry.id })),
  ], { title: `PDF-to-Markdown for ${folder.name}`, placeHolder: "Save your choice for this project. You can change it later in the Zotero gear menu." });
  if (!choice) return;
  const assertConfigSaved = async () => {
    const configPath = vscode.Uri.joinPath(folder.uri, CONFIG_FILE).fsPath;
    if (vscode.workspace.textDocuments.some((document) => document.uri.fsPath === configPath && document.isDirty)) {
      throw new Error("Save the open project configuration before changing PDF-to-Markdown settings.");
    }
  };
  await assertConfigSaved();
  if (choice.model === null) {
    await saveOcrSettings(root, { enabled: false, model: state.selectedModel });
    projects.log("PDF only selected. Automatic Markdown generation is disabled for this project.");
    return;
  }
  const model = OCR_MODELS.find((entry) => entry.id === choice.model)!;
  if (model.id === "ocria-nano" && !state.installed.includes(model.id)) {
    const accepted = await vscode.window.showInformationMessage(
      "OCRia-nano-1 uses a separate model license. Personal and research use are permitted; commercial and competing-product restrictions apply. Review the license before installing.",
      { modal: true, detail: `${model.license}\nDownload: ${model.download}\nPython 3.11+ is required. Runtime, models and caches are stored under this project's .zotero/ocr/.` },
      "Accept license and install", "Open license");
    if (accepted === "Open license") { await vscode.env.openExternal(vscode.Uri.parse(model.license)); return; }
    if (accepted !== "Accept license and install") return;
  } else if (!state.installed.includes(model.id)) {
    const accepted = await vscode.window.showInformationMessage(`Install ${model.label} for this project?`,
      { modal: true, detail: `Download: ${model.download}\nPython 3.11+ is required. Runtime, models and caches are stored under .zotero/ocr/.\nLicense: ${model.license}` }, "Install for this project");
    if (accepted !== "Install for this project") return;
  }
  await assertConfigSaved();
  await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Setting up ${model.label}`, cancellable: false }, async (progress) => {
    await installOcr(root, model.id, {
      pythonPath: vscode.workspace.getConfiguration("zoteroLatexAssistant").get<string>("ocrPythonPath", process.platform === "win32" ? "python" : "python3"),
      acceptModelLicense: model.id === "ocria-nano",
      log: (line) => { const message = line.trim(); projects.log(message); progress.report({ message: message.slice(-160) }); },
      beforeSave: assertConfigSaved,
    });
  });
  void vscode.window.showInformationMessage(`${model.label} is ready. Markdown generation is enabled for ${folder.name}.`);
}
