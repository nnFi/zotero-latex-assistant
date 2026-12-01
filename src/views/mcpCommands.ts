import * as vscode from "vscode";
import { configureBundledMcp, mcpConfigFile, PROJECT_MCP_SERVER } from "../config/mcp";
import { getClientOptions, CONFIG_SECTION } from "../config/settings";
import { projectPath } from "../config/project";
import type { ProjectController } from "./projectCommands";
import { mcpSetupOptions } from "./mcpSetupOptions";

export function registerMcpCommands(context: vscode.ExtensionContext, projects: ProjectController): void {
  for (const { client, command, label, nextStep } of mcpSetupOptions) {
    context.subscriptions.push(vscode.commands.registerCommand(
      `zoteroLatexAssistant.${command}`, () => projects.run(async () => {
        const folder = await projects.folder();
        if (!folder) return;
        const configFile = mcpConfigFile(client);
        for (const relative of [configFile, PROJECT_MCP_SERVER]) {
          const configPath = await projectPath(folder.uri.fsPath, relative);
          const workspaceConfigPath = vscode.Uri.joinPath(folder.uri, relative).fsPath;
          if (vscode.workspace.textDocuments.some((document) => (document.uri.fsPath === configPath || document.uri.fsPath === workspaceConfigPath) && document.isDirty)) {
            throw new Error("Save the open MCP configuration and server file before setting up the connection.");
          }
        }
        const options = getClientOptions();
        const node = vscode.workspace.getConfiguration(CONFIG_SECTION).get<string>("nodePath", "node");
        const bundledServer = vscode.Uri.joinPath(context.extensionUri, "dist", "mcp", "server.cjs").fsPath;
        const file = await configureBundledMcp(folder.uri.fsPath, client, bundledServer, node, options.apiUrl!, options.timeoutMs!);
        await vscode.window.showTextDocument(vscode.Uri.file(await projectPath(folder.uri.fsPath, file)));
        void vscode.window.showInformationMessage(`${label} MCP configured. ${nextStep} Test with zotero_get_context.`);
      })));
  }
}
