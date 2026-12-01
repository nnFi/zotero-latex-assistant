import { createHash } from "node:crypto";
import { z } from "zod";
import { projectPath, readProjectConfig, readProjectText, writeProjectText } from "../config/project";
import { OCR_MODELS } from "../ocr/models";
import type { OcrRuntime } from "../ocr/runtime";
import { ZoteroError } from "../shared/errors";
import { readLocalAttachmentFile } from "./attachmentFiles";
import { importLocalFile, type AttachmentImportContext } from "./attachmentImport";
import { isTrashedData } from "./validation";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const receiptSchema = z.object({ sourceSha256: z.string(), modelFingerprint: z.string(), expectedVersion: z.number().int().nonnegative(),
  markdown: z.string().min(1).max(20 * 1024 * 1024), markdownSha256: z.string() }).strict();

export async function generateSourceMarkdown(context: AttachmentImportContext, pdfKey: string, runtime: OcrRuntime) {
  const { root, client, library, parentKey } = context;
  const config = await readProjectConfig(root);
  if (!config?.ocr?.enabled || !config.ocr.model) return { status: "pdf-only" as const, reason: "Markdown generation is disabled for this project." };
  const model = config.ocr.model;
  const installation = await runtime.installed(root, model);
  if (!installation) return { status: "pdf-only" as const, reason: "The selected OCR model is not installed for this project. Install it from the Zotero gear menu." };
  const sourceParent = await context.parent();
  const original = await client.getItem(library, pdfKey);
  if (original.data.itemType !== "attachment" || original.data.parentItem !== parentKey || original.data.contentType !== "application/pdf"
    || isTrashedData(original.data) || original.serverId !== context.serverId) throw new Error("Select a PDF attachment belonging to this source.");
  const pdf = await readLocalAttachmentFile(await client.attachmentFileUrl(library, pdfKey), "pdf");
  const id = hash(JSON.stringify({ serverId: context.serverId, library, parentKey, pdfKey, source: pdf.sha256, model, fingerprint: installation.fingerprint }));
  const relative = `.zotero/ocr/output/${id}`;
  const receiptText = await readProjectText(root, `${relative}.json`);
  const recheck = async () => {
    await context.checkProject();
    client.clearCache();
    const current = await client.getItem(library, pdfKey);
    if (current.version !== original.version || current.data.parentItem !== parentKey || isTrashedData(current.data)) {
      throw new ZoteroError("CONFLICT", "The source PDF attachment changed during Markdown generation.");
    }
    if ((await readLocalAttachmentFile(await client.attachmentFileUrl(library, pdfKey), "pdf")).sha256 !== pdf.sha256) {
      throw new ZoteroError("CONFLICT", "The PDF bytes changed during Markdown generation.");
    }
  };
  let receipt: z.infer<typeof receiptSchema>;
  if (receiptText) {
    receipt = receiptSchema.parse(JSON.parse(receiptText));
    if (receipt.sourceSha256 !== pdf.sha256 || receipt.modelFingerprint !== installation.fingerprint || hash(receipt.markdown) !== receipt.markdownSha256) {
      throw new ZoteroError("CONFLICT", "The saved Markdown generation receipt changed. Existing files were not overwritten.");
    }
  } else {
    const text = await runtime.convert(root, model, pdf.localPath);
    if (!text.trim() || text.includes("\0") || Buffer.byteLength(text) > 20 * 1024 * 1024 - 1024) throw new Error("OCR returned invalid or oversized Markdown.");
    const markdown = `<!-- Zotero PDF-to-Markdown; source attachment: ${pdfKey}; source SHA-256: ${pdf.sha256}; model: ${model} -->\n\n${text}\n`;
    await recheck();
    if ((await context.parent()).version !== sourceParent.version) throw new ZoteroError("CONFLICT", "The source changed during OCR. Read its metadata again.");
    receipt = { sourceSha256: pdf.sha256, modelFingerprint: installation.fingerprint, expectedVersion: sourceParent.version,
      markdown, markdownSha256: hash(markdown) };
    // Persist the exact output before starting any upload, so retries never generate different bytes.
    await writeProjectText(root, `${relative}.json`, JSON.stringify(receipt), undefined);
  }
  const previous = await readProjectText(root, `${relative}.md`);
  if (previous !== undefined && previous !== receipt.markdown) throw new ZoteroError("CONFLICT", "The generated Markdown file was edited. It was not overwritten.");
  if (previous === undefined) await writeProjectText(root, `${relative}.md`, receipt.markdown, undefined);
  const result = await importLocalFile({ ...context, checkProject: recheck }, await projectPath(root, `${relative}.md`),
    `ocr-${id}`, receipt.expectedVersion, "markdown", `Full text (Markdown · ${OCR_MODELS.find((entry) => entry.id === model)!.label})`);
  return { status: result.status, model, attachmentKey: result.attachmentKey, sourceAttachmentKey: pdfKey,
    localPath: result.localPath, sha256: result.sha256 };
}
