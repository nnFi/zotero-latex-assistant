import { createHash, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { lstat, mkdir, readFile, realpath, rm } from "node:fs/promises";
import * as path from "node:path";
import { CONFIG_FILE, newProjectConfig, parseProjectConfig, projectPath, readProjectConfig, readProjectText, saveProjectConfig, writeProjectText } from "../config/project";
import { withProjectWriteLock } from "../config/projectLock";
import type { OcrModelId, OcrSettings } from "../shared/types";
import { OCR_WORKER } from "./pythonWorker";
import { OCR_MODELS, isOcrModel } from "./models";

const workerHash = createHash("sha256").update(OCR_WORKER + JSON.stringify(OCR_MODELS.map(({ id, packages }) => ({ id, packages })))).digest("hex");
const relativeBase = (model: OcrModelId) => `.zotero/ocr/${model}`;
const pythonRelative = (model: OcrModelId) => `${relativeBase(model)}/venv/${process.platform === "win32" ? "Scripts/python.exe" : "bin/python"}`;
export interface OcrInstallation { model: OcrModelId; fingerprint: string }
export interface OcrRuntime {
  installed(root: string, model: OcrModelId): Promise<OcrInstallation | undefined>;
  convert(root: string, model: OcrModelId, source: string): Promise<string>;
}
export type OcrExecutor = (executable: string, args: readonly string[], options: { cwd: string; env: NodeJS.ProcessEnv; timeoutMs: number; log?: (line: string) => void }) => Promise<string>;

export const executeOcr: OcrExecutor = (executable, args, options) => new Promise((resolve, reject) => {
  const child = spawn(executable, [...args], { cwd: options.cwd, env: options.env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let output = "", errors = "", timedOut = false;
  const timer = setTimeout(() => { timedOut = true; child.kill(); }, options.timeoutMs);
  child.stdout.on("data", (chunk: Buffer) => { output = (output + chunk.toString()).slice(-65536); options.log?.(chunk.toString()); });
  child.stderr.on("data", (chunk: Buffer) => { errors = (errors + chunk.toString()).slice(-8000); options.log?.(chunk.toString()); });
  child.on("error", (error) => { clearTimeout(timer); reject(error); });
  child.on("close", (code) => {
    clearTimeout(timer);
    if (timedOut) reject(new Error("The local OCR process exceeded its time limit. The PDF was not changed."));
    else if (code !== 0) reject(new Error(`Local OCR process failed (${code}): ${errors.slice(-3000)}`));
    else resolve(output);
  });
});

async function environment(root: string, model: OcrModelId, offline: boolean): Promise<NodeJS.ProcessEnv> {
  const base = await projectPath(root, relativeBase(model));
  const env: NodeJS.ProcessEnv = { ...process.env, PYTHONNOUSERSITE: "1", PIP_DISABLE_PIP_VERSION_CHECK: "1", PIP_NO_INPUT: "1",
    PIP_CONFIG_FILE: process.platform === "win32" ? "NUL" : "/dev/null",
    PIP_CACHE_DIR: path.join(base, "cache/pip"), HF_HOME: path.join(base, "cache/huggingface"),
    XDG_CACHE_HOME: path.join(base, "cache"), TORCH_HOME: path.join(base, "cache/torch"),
    LITEPARSE_MODEL_DIR: path.join(base, "models"), TMPDIR: path.join(base, "tmp"), TEMP: path.join(base, "tmp"), TMP: path.join(base, "tmp"),
    HF_HUB_OFFLINE: offline ? "1" : "0", TRANSFORMERS_OFFLINE: offline ? "1" : "0", HF_HUB_DISABLE_TELEMETRY: "1", DO_NOT_TRACK: "1" };
  for (const name of ["PIP_TARGET", "PIP_PREFIX", "PIP_USER", "PYTHONHOME", "PYTHONPATH", "VIRTUAL_ENV"]) delete env[name];
  for (const relative of ["cache", "cache/pip", "cache/huggingface", "cache/torch", "models", "tmp"]) {
    await mkdir(await projectPath(root, `${relativeBase(model)}/${relative}`), { recursive: true });
  }
  return env;
}

export async function installedOcr(root: string, model: OcrModelId): Promise<OcrInstallation | undefined> {
  try {
    const text = await readProjectText(root, `${relativeBase(model)}/installed.json`);
    if (!text) return undefined;
    const marker = JSON.parse(text);
    if (marker.model !== model || marker.worker !== workerHash || marker.platform !== process.platform || marker.arch !== process.arch
      || !Array.isArray(marker.files) || !marker.files.length || marker.files.length > 500) return undefined;
    if (!(await lstat(await projectPath(root, pythonRelative(model)))).isFile()) return undefined;
    for (const relative of marker.files) {
      if (typeof relative !== "string" || !relative.startsWith(relativeBase(model) + "/")
        || !(await lstat(await projectPath(root, relative))).isFile()) return undefined;
    }
    return { model, fingerprint: createHash("sha256").update(text).digest("hex") };
  } catch (error) {
    if (error instanceof Error && /outside|symlink/.test(error.message)) throw error;
    return undefined;
  }
}

export async function ocrStatus(root: string, runtime: OcrRuntime = localOcrRuntime) {
  const config = await readProjectConfig(root);
  const installed = (await Promise.all(OCR_MODELS.map(async (model) => (await runtime.installed(root, model.id)) ? model.id : undefined)))
    .filter((model): model is OcrModelId => model !== undefined);
  const selectedModel = config?.ocr?.model ?? null;
  const enabled = config?.ocr?.enabled ?? false;
  return { configured: config?.ocr !== undefined, enabled, selectedModel, installed,
    available: enabled && selectedModel !== null && installed.includes(selectedModel) };
}

export async function saveOcrSettings(root: string, settings: OcrSettings, expectedOcr?: string): Promise<void> {
  await withProjectWriteLock(root, async () => {
    const snapshot = await readProjectText(root, CONFIG_FILE);
    const config = snapshot === undefined ? newProjectConfig() : parseProjectConfig(JSON.parse(snapshot));
    if (expectedOcr !== undefined && JSON.stringify(config.ocr ?? null) !== expectedOcr) {
      throw new Error("OCR settings changed during installation. The installed model is available; select it again to enable it.");
    }
    await saveProjectConfig(root, { ...config, ocr: settings }, snapshot);
  });
}

export async function installOcr(root: string, model: OcrModelId, options: { pythonPath?: string; acceptModelLicense?: boolean; log?: (line: string) => void; beforeSave?: () => Promise<void> } = {}, execute: OcrExecutor = executeOcr): Promise<void> {
  root = await realpath(root);
  if (!isOcrModel(model)) throw new Error("Unknown OCR model.");
  if (model === "ocria-nano" && !options.acceptModelLicense) throw new Error("Review and accept the OCRia-nano-1 model license before installation.");
  const originalOcr = JSON.stringify((await readProjectConfig(root))?.ocr ?? null);
  const lock = await projectPath(root, ".zotero/ocr/install.lock");
  await mkdir(path.dirname(lock), { recursive: true });
  try { await mkdir(lock); } catch { throw new Error("An OCR installation is already running for this project."); }
  try {
    if (await readProjectText(root, ".zotero/ocr/.gitignore") === undefined) {
      await writeProjectText(root, ".zotero/ocr/.gitignore", "*\n!.gitignore\n", undefined);
    }
    if (!await installedOcr(root, model)) {
      const base = await projectPath(root, relativeBase(model));
      const env = await environment(root, model, false);
      const common = { cwd: root, env, timeoutMs: 30 * 60 * 1000, ...(options.log ? { log: options.log } : {}) };
      const python = options.pythonPath || (process.platform === "win32" ? "python" : "python3");
      await execute(python, ["-I", "-c", "import sys; assert sys.version_info >= (3, 11), 'Python 3.11 or later is required'"], common);
      await execute(python, ["-I", "-m", "venv", "--copies", path.join(base, "venv")], common);
      const executable = await projectPath(root, pythonRelative(model));
      if (model === "granite-docling-500m" && process.platform !== "darwin") {
        await execute(executable, ["-I", "-m", "pip", "install", "--no-user", "--index-url", "https://download.pytorch.org/whl/cpu", "torch"], common);
      }
      await execute(executable, ["-I", "-m", "pip", "install", "--no-user", ...OCR_MODELS.find((entry) => entry.id === model)!.packages], common);
      const stdout = await execute(executable, ["-I", "-c", OCR_WORKER, "prepare", model], common);
      const prepared = JSON.parse(stdout.trim().split("\n").at(-1)!);
      if (!Array.isArray(prepared.files) || !prepared.files.length) throw new Error("OCR installation did not verify its model files.");
      const files: string[] = [];
      for (const file of prepared.files) {
        const relative = path.relative(root, file).split(path.sep).join("/");
        if (!relative.startsWith(relativeBase(model) + "/") || !(await lstat(await projectPath(root, relative))).isFile()) {
          throw new Error("OCR model files must stay inside this project's .zotero folder.");
        }
        files.push(relative);
      }
      const marker = `${relativeBase(model)}/installed.json`;
      await writeProjectText(root, marker, JSON.stringify({ model, worker: workerHash, platform: process.platform, arch: process.arch, files }), await readProjectText(root, marker));
    }
    await options.beforeSave?.();
    await saveOcrSettings(root, { enabled: true, model }, originalOcr);
  } finally { await rm(lock, { recursive: true, force: true }); }
}

export async function convertWithOcr(root: string, model: OcrModelId, source: string, execute: OcrExecutor = executeOcr): Promise<string> {
  if (!await installedOcr(root, model)) throw new Error("The selected OCR model is not installed for this project. Use the Zotero gear menu to install it.");
  const temporary = await projectPath(root, `${relativeBase(model)}/tmp/${randomUUID()}.md`);
  try {
    await execute(await projectPath(root, pythonRelative(model)), ["-I", "-c", OCR_WORKER, "convert", model, source, temporary],
      { cwd: root, env: await environment(root, model, true), timeoutMs: 60 * 60 * 1000 });
    const stat = await lstat(temporary);
    if (!stat.isFile() || stat.size > 20 * 1024 * 1024) throw new Error("Invalid Markdown output.");
    const markdown = await readFile(temporary, "utf8");
    if (!markdown.trim() || markdown.includes("\0")) throw new Error("OCR returned empty or binary Markdown.");
    return markdown;
  } finally { await rm(temporary, { force: true }); }
}

export const localOcrRuntime: OcrRuntime = { installed: installedOcr, convert: convertWithOcr };
