import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, writeFile, rm, symlink, readFile } from "node:fs/promises";
import * as path from "node:path";
import { tmpdir } from "node:os";
import { CONFIG_FILE, parseProjectConfig, readProjectConfig, readProjectText, newProjectConfig } from "../src/config/project";
import { convertWithOcr, installOcr, installedOcr, ocrStatus, saveOcrSettings, type OcrExecutor } from "../src/ocr/runtime";

async function fixture(t: { after(fn: () => Promise<void>): void }) {
  const root = await mkdtemp(path.join(tmpdir(), "zotero-ocr-"));
  t.after(() => rm(root, { force: true, recursive: true }));
  const calls: { executable: string; args: readonly string[]; env: NodeJS.ProcessEnv }[] = [];
  const execute: OcrExecutor = async (executable, args, options) => {
    calls.push({ executable, args, env: options.env });
    if (args.includes("venv")) {
      const binary = path.join(args.at(-1)!, process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
      await mkdir(path.dirname(binary), { recursive: true }); await writeFile(binary, "fixture interpreter");
    }
    if (args.includes("prepare")) {
      const file = path.join(options.env.LITEPARSE_MODEL_DIR!, "fixture.onnx");
      await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, "model fixture");
      return JSON.stringify({ files: [file] });
    }
    if (args.includes("convert")) { await writeFile(args.at(-1)!, "# Paper\n\n| A | B |\n|---|---|\n| 1 | 2 |\n"); }
    return "";
  };
  return { root, calls, execute };
}

test("OCR opt-out and the selected model survive reloads, library changes and disabled generation", async (t) => {
  const { root, calls } = await fixture(t);
  await saveOcrSettings(root, { enabled: false, model: null });
  assert.deepEqual((await readProjectConfig(root))!.ocr, { enabled: false, model: null });
  await saveOcrSettings(root, { enabled: true, model: "granite-docling-500m" });
  assert.deepEqual(await ocrStatus(root), { configured: true, enabled: true, selectedModel: "granite-docling-500m", installed: [], available: false });
  await saveOcrSettings(root, { enabled: false, model: "granite-docling-500m" });
  assert.equal((await readProjectConfig(root))!.ocr!.model, "granite-docling-500m");
  assert.equal(calls.length, 0);
  assert.equal(parseProjectConfig(newProjectConfig()).ocr, undefined, "Legacy projects are undecided, never implicitly opted in");
  for (const ocr of [{ enabled: true, model: null }, { enabled: true, model: "arbitrary" }, { enabled: true, model: ["ocria-nano"] },
    { enabled: "yes", model: null }, { enabled: false, model: null, command: "sh" }]) {
    assert.throws(() => parseProjectConfig({ ...newProjectConfig(), ocr }), /OCR/);
  }
});

test("explicit installation keeps runtime, model downloads and caches inside the project, and enables only after verification", async (t) => {
  for (const model of ["ocria-nano", "granite-docling-500m"] as const) {
    const f = await fixture(t);
    await installOcr(f.root, model, { acceptModelLicense: true }, f.execute);
    assert.equal((await readProjectConfig(f.root))!.ocr!.model, model);
    assert((await ocrStatus(f.root)).available);
    assert(await installedOcr(f.root, model));
    for (const call of f.calls) {
      for (const name of ["PIP_CACHE_DIR", "HF_HOME", "LITEPARSE_MODEL_DIR", "TORCH_HOME", "TMPDIR"]) {
        assert(call.env[name]!.startsWith(path.join(f.root, ".zotero/ocr", model)), name);
      }
    }
    const count = f.calls.length;
    await installOcr(f.root, model, { acceptModelLicense: true }, f.execute);
    assert.equal(f.calls.length, count, "Switching back to an installed model does not redownload it");
    assert.match(await convertWithOcr(f.root, model, path.join(f.root, "paper.pdf"), f.execute), /\| 1 \| 2 \|/);
    assert.equal(f.calls.at(-1)!.env.HF_HUB_OFFLINE, "1");
    await rm(path.join(f.root, ".zotero/ocr", model, "models/fixture.onnx"));
    assert.equal(await installedOcr(f.root, model), undefined);
    await assert.rejects(convertWithOcr(f.root, model, "/paper.pdf", f.execute), /not installed/);
  }
});

test("license rejection, failed installation and escaping model paths cannot enable OCR", async (t) => {
  const f = await fixture(t);
  await saveOcrSettings(f.root, { enabled: false, model: null });
  const original = await readProjectText(f.root, CONFIG_FILE);
  await assert.rejects(installOcr(f.root, "ocria-nano", {}, f.execute), /license/);
  assert.equal(f.calls.length, 0);
  await assert.rejects(installOcr(f.root, "granite-docling-500m", {}, async () => { throw new Error("Download failed"); }), /Download failed/);
  assert.equal(await readProjectText(f.root, CONFIG_FILE), original);
  const outside = await fixture(t);
  const bad: OcrExecutor = async (executable, args, options) => {
    if (args.includes("prepare")) {
      const file = path.join(outside.root, "outside.onnx"); await writeFile(file, "external model");
      return JSON.stringify({ files: [file] });
    }
    return f.execute(executable, args, options);
  };
  await assert.rejects(installOcr(f.root, "granite-docling-500m", {}, bad), /inside/);
  assert.equal(await readProjectText(f.root, CONFIG_FILE), original);
  await rm(path.join(f.root, ".zotero/ocr"), { recursive: true });
  await symlink(outside.root, path.join(f.root, ".zotero/ocr"), "dir");
  await assert.rejects(installOcr(f.root, "granite-docling-500m", {}, f.execute), /symlink/);
  assert.equal(await readFile(path.join(f.root, CONFIG_FILE), "utf8"), original);
});
