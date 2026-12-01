import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { configureBundledMcp, mcpConfigFile, PROJECT_MCP_SERVER } from "../src/config/mcp";
import { readProjectText } from "../src/config/project";

async function fixture(t: { after(fn: () => Promise<void>): void }) {
  const root = await mkdtemp(path.join(tmpdir(), "zotero-mcp-setup-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const project = path.join(root, "project with spaces");
  await mkdir(project);
  const bundle = path.join(root, "bundled server.cjs");
  const text = "throw new Error('Setup must never execute this file');\n";
  await writeFile(bundle, text);
  return { root, project, bundle, text };
}

test("MCP setup refreshes the project server, preserves client settings and leaves identical setups untouched", async (t) => {
  const f = await fixture(t);
  const setup = () => configureBundledMcp(f.project, "vscode", f.bundle, "/node with spaces/node", "http://localhost:23119/api/", 5000);
  await mkdir(path.join(f.project, ".vscode"));
  const previous = `{
  // Keep the user's comment and other server.
  "servers": {
    "other": { "command": "other" },
    "zotero_latex_assistant": { "command": "node", "args": ["/old/server.cjs", "--project", ${JSON.stringify(f.project)}], "env": { "EXTRA": "keep" } }
  }
}\n`;
  await writeFile(path.join(f.project, ".vscode/mcp.json"), previous);
  assert.equal(await setup(), ".vscode/mcp.json");
  const next = (await readProjectText(f.project, ".vscode/mcp.json"))!;
  assert(next.includes("// Keep the user's comment"));
  assert(next.includes('"EXTRA": "keep"'));
  assert(next.includes('"other": { "command": "other" }'));
  assert(next.includes(JSON.stringify(path.join(f.project, PROJECT_MCP_SERVER))));
  assert.equal(await readProjectText(f.project, PROJECT_MCP_SERVER), f.text);
  const backupBase = path.join(f.project, ".zotero/backups");
  const backups = await readdir(backupBase);
  assert.equal(await readFile(path.join(backupBase, backups[0]!, ".vscode/mcp.json"), "utf8"), previous);
  await setup();
  assert.deepEqual(await readdir(backupBase), backups, "Identical setup creates no new backup");
  const updated = f.text + "// New extension version\n";
  await writeFile(f.bundle, updated);
  await setup();
  assert.equal(await readProjectText(f.project, PROJECT_MCP_SERVER), updated);
  assert.equal(await readProjectText(f.project, ".vscode/mcp.json"), next);
  const newBackups = (await readdir(backupBase)).filter((name) => !backups.includes(name));
  assert.equal(newBackups.length, 1);
  assert.equal(await readFile(path.join(backupBase, newBackups[0]!, PROJECT_MCP_SERVER), "utf8"), f.text);
});

for (const client of ["codex", "claude", "cursor", "vscode"] as const) {
  test(`${client} setup leaves an unrelated existing server and the project bundle unchanged`, async (t) => {
    const f = await fixture(t);
    await configureBundledMcp(f.project, client, f.bundle, "node", "http://localhost:23119/api/", 5000);
    const file = mcpConfigFile(client);
    const previous = client === "codex" ? '[mcp_servers.zotero_latex_assistant]\ncommand = "custom"\n'
      : JSON.stringify({ [client === "vscode" ? "servers" : "mcpServers"]: { zotero_latex_assistant: { type: "http", url: "https://example.com" } } });
    await writeFile(path.join(f.project, file), previous);
    await writeFile(f.bundle, f.text + "// Do not deploy on configuration conflict\n");
    await assert.rejects(configureBundledMcp(f.project, client, f.bundle, "node", "http://localhost:23119/api/", 5000), /unmanaged|unrelated/);
    assert.equal(await readProjectText(f.project, file), previous);
    assert.equal(await readProjectText(f.project, PROJECT_MCP_SERVER), f.text);
  });
}

test("MCP setup rejects a missing bundle and paths escaping the project without creating configuration", async (t) => {
  const f = await fixture(t);
  await assert.rejects(configureBundledMcp(f.project, "claude", path.join(f.root, "missing.cjs"), "node", "http://localhost:23119/api/", 5000), /ENOENT/);
  assert.deepEqual(await readdir(f.project), []);
  const outside = path.join(f.root, "outside");
  await mkdir(outside);
  await mkdir(path.join(f.project, ".zotero"));
  await symlink(outside, path.join(f.project, ".zotero/mcp"), process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(configureBundledMcp(f.project, "claude", f.bundle, "node", "http://localhost:23119/api/", 5000), /outside the project/);
  assert.deepEqual(await readdir(outside), []);
  assert.equal(await readProjectText(f.project, ".mcp.json"), undefined);
});
