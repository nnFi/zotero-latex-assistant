import { constants } from "node:fs";
import { open, realpath } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import * as path from "node:path";
import { ZoteroError } from "../shared/errors";

const maxFileBytes = 100 * 1024 * 1024;
export interface LocalAttachmentFile {
  localPath: string; fileUri: string; sizeBytes: number; sha256: string; mtimeMs: number; data: Buffer;
}

export interface UploadAttachmentFile extends LocalAttachmentFile { filename: string; md5: string }
export type AttachmentFileFormat = "pdf" | "markdown";

/** Explicit local input for an attachment write; URLs and relative paths are not accepted. */
export async function readFileForUpload(filePath: string, format: AttachmentFileFormat): Promise<UploadAttachmentFile> {
  if (!path.isAbsolute(filePath) || /[\x00-\x1f]/.test(filePath)) throw new Error("Supply an absolute local attachment file path.");
  const filename = path.basename(filePath);
  if (!(format === "pdf" ? /\.pdf$/i : /\.md$/i).test(filename) || filename.includes("\\") || Buffer.byteLength(filename, "utf8") > 255) {
    throw new Error(`Supply a ${format === "pdf" ? "PDF filename ending in .pdf" : "Markdown filename ending in .md"} with at most 255 UTF-8 bytes.`);
  }
  const file = await readLocalAttachmentFile(pathToFileURL(filePath).href, format);
  return { ...file, filename, md5: createHash("md5").update(file.data).digest("hex") };
}

/** Accept only a local path obtained from Zotero for a verified attachment. */
export async function readLocalAttachmentFile(fileUrl: string, format: AttachmentFileFormat): Promise<LocalAttachmentFile> {
  let url: URL;
  try { url = new URL(fileUrl.trim()); } catch { throw new Error("Zotero did not provide a local attachment file URL."); }
  if (url.protocol !== "file:" || url.hostname || url.search || url.hash || url.username || url.password) {
    throw new Error("Only local file URLs returned by Zotero are supported; remote files are not downloaded.");
  }
  let localPath: string;
  try { localPath = await realpath(fileURLToPath(url)); }
  catch { throw new Error("The attachment is not available on this computer. Locate or download it in Zotero first."); }
  const file = await open(localPath, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
    .catch(() => { throw new Error("The local attachment could not be opened. Check it in Zotero."); });
  try {
    const before = await file.stat();
    if (!before.isFile() || before.size < (format === "pdf" ? 5 : 1) || before.size > (format === "pdf" ? maxFileBytes : 20 * 1024 * 1024)) {
      throw new Error(`The attachment must be a regular ${format === "pdf" ? "PDF file no larger than 100 MiB" : "Markdown file no larger than 20 MiB"}.`);
    }
    const buffer = Buffer.alloc(before.size + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length, length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    const after = await file.stat();
    if (length !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs) {
      throw new ZoteroError("CONFLICT", "The file changed while reading. Read the attachment again.");
    }
    const data = buffer.subarray(0, length);
    if (format === "pdf" && !data.subarray(0, 1024).includes(Buffer.from("%PDF-"))) throw new Error("The Zotero attachment does not contain a PDF file.");
    if (format === "markdown") {
      try { new TextDecoder("utf-8", { fatal: true }).decode(data); }
      catch { throw new Error("The Markdown attachment is not valid UTF-8 text."); }
      if (data.includes(0)) throw new Error("The Markdown attachment contains binary data.");
    }
    return { localPath, fileUri: pathToFileURL(localPath).href, sizeBytes: length, mtimeMs: Math.trunc(before.mtimeMs),
      sha256: createHash("sha256").update(data).digest("hex"), data };
  } finally { await file.close(); }
}

