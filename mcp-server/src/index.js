#!/usr/bin/env node
// Serveur MCP Stance — lecture seule, expose les donnees de risque de depart
// stockees dans Airtable a n'importe quel agent compatible MCP, via
// transport stdio. (lire_trajectoire existe en code mais n'est pas
// enregistre — voir "Decisions d'architecture" dans le README.)

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { loadEnv } from './env.js';
import { AirtableError } from './airtable.js';
import { logAuditEntry } from './audit.js';
import * as listerProfilsCritiques from './tools/listerProfilsCritiques.js';
import * as lireProfilRisque from './tools/lireProfilRisque.js';
// lire_trajectoire n'est volontairement pas enregistre ci-dessous : voir
// "Decisions d'architecture" dans le README.

loadEnv();

const server = new McpServer({
  name: 'stance-risque-mcp',
  version: '1.0.0'
});

// Enregistre un outil en l'enveloppant dans : validation (deja faite par le
// SDK via inputShape/zod) -> execution -> journal d'audit -> mise en forme
// de la reponse MCP. Chaque module d'outil ne fournit que sa logique metier
// (execute), jamais la plomberie MCP/audit.
function registerTool(toolModule) {
  const { name, description, inputShape, execute } = toolModule;

  server.registerTool(
    name,
    { description, inputSchema: inputShape },
    async (params) => {
      try {
        const result = await execute(params);
        const resultCount = Array.isArray(result) ? result.length : 1;

        await logAuditEntry({ tool: name, params, success: true, resultCount });

        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
        };
      } catch (err) {
        const message =
          err instanceof AirtableError
            ? err.message
            : `Erreur inattendue dans ${name} : ${err.message}`;

        await logAuditEntry({ tool: name, params, success: false, error: message });

        return {
          content: [{ type: 'text', text: message }],
          isError: true
        };
      }
    }
  );
}

registerTool(listerProfilsCritiques);
registerTool(lireProfilRisque);

const transport = new StdioServerTransport();
await server.connect(transport);
