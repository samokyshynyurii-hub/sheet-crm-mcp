# Sheet CRM for Claude

A small remote MCP server that lets Claude search and add contacts in one Google Sheet.

[![Claude finds a contact in the sheet](docs/find.png)](docs/demo.mp4)

[Watch the 42-second demo](docs/demo.mp4). It is recreated from a test run with made-up contacts.

| Add a contact | Duplicates are refused |
|---|---|
| ![A new row is added](docs/add.png) | ![A repeated email is refused](docs/duplicates.png) |

**Two tools only**
- `search_contacts`: find people by name, company, phone, email or notes
- `add_contact`: add one new row, refusing duplicates by email or phone

There is no edit, delete or bulk tool, so Claude has nothing to call that could damage the list.

**Security**
- The Google key and the connector password are stored as host secrets, never in the code.
- The Google service account sees only the sheets shared with it.
- Sign-in uses OAuth with PKCE, only Claude's callback addresses are accepted, and 5 wrong passwords cause a 15-minute block.
- Text is stored as plain text, so a contact name cannot run as a formula.

**Stack:** Cloudflare Workers, Model Context Protocol SDK, Google Sheets API.

**What is in this repository:** the demo and [src/mcp.js](src/mcp.js), which defines the two tools. Sign-in, the Google Sheets connection, tests and the setup script are in a private repository. Clients get the full source code with their project.

Copyright 2026 Yurii Samokyshyn. All rights reserved.
