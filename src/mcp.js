// The MCP server: exactly two tools. There is no edit or delete tool to call.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { appendContact, findDuplicate, readContacts, search } from "./sheets.js";

const MAX_RESULTS = 20;
const reply = (data) => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
const guard = (fn) => async (args) => {
  try {
    return reply(await fn(args));
  } catch (e) {
    return { isError: true, content: [{ type: "text", text: e.message }] };
  }
};
const line = (max) => z.string().trim().max(max);

function buildServer(env) {
  const server = new McpServer({ name: "sheet-crm", version: "1.0.0" });

  server.registerTool(
    "search_contacts",
    {
      title: "Search contacts",
      description: "Find contacts in the CRM sheet by name, company, phone, email or notes. Returns up to 20 matches.",
      inputSchema: { query: line(200).min(1).describe("Words or a phone number to look for") },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    guard(async ({ query }) => {
      const found = search(await readContacts(env), query);
      return { total: found.length, contacts: found.slice(0, MAX_RESULTS) };
    }),
  );

  server.registerTool(
    "add_contact",
    {
      title: "Add a contact",
      description:
        "Add ONE new contact as a new row. Needs a name plus an email or a phone. Refuses duplicates. Cannot change or delete existing rows.",
      inputSchema: {
        name: line(120).min(1),
        company: line(120).optional(),
        phone: line(40).optional(),
        email: z.email().max(200).optional(),
        notes: line(500).optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    guard(async (contact) => {
      if (!contact.email && !contact.phone) throw new Error("Give an email or a phone number.");
      const existing = findDuplicate(await readContacts(env), contact);
      if (existing) return { added: false, reason: "This email or phone is already in the sheet.", existing };
      await appendContact(env, contact);
      return { added: true, contact };
    }),
  );

  return server;
}

export default {
  async fetch(request, env) {
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await buildServer(env).connect(transport);
    return transport.handleRequest(request);
  },
};
