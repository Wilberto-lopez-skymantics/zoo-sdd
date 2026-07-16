# Zoo SDD Enterprise Workspace Template

A portable, agent-agnostic Spec-Driven Development (SDD) workspace template and tooling repository. This project provides a unified architecture to distribute, enforce, and audit the SDD pipeline across engineering teams.

## Repository Components

1.  **SDD Pipeline Template (`specs/.sdd/`)**: Self-contained Stage Contracts (`CONTEXT.md` files) implementing the Interpretable Context Methodology (ICM).
2.  **Zoo Code Custom Modes (`.roomodes`)**: Preconfigured agent profiles tailored for each pipeline stage (Brainstormer, Critic, Planner, Coder, QA).
3.  **MCP Server Boilerplate (`mcp-server/`)**: A TypeScript skeleton using the Model Context Protocol (MCP) to develop custom enterprise-grade agent tools (e.g. CI/CD hooks, security filters, state logging).
4.  **Installer (`setup.sh`)**: A CLI script to bootstrap any existing or new repository with the SDD workspace setup.

---

## Getting Started (Quick Start)

To install this Spec-Driven Development workspace configuration into a target project:

```bash
# In the zoo-sdd repository root:
./setup.sh /path/to/your-target-project
```

This will:
1.  Copy the pipeline templates to `/path/to/your-target-project/specs/`.
2.  Copy `.cursorrules` and `CLAUDE.md` to ensure IDE awareness.
3.  Create or configure `/path/to/your-target-project/.roomodes` to enable the custom Zoo Code agent profiles.

---

## Configuring Zoo Code Extension (Step-by-Step)

### 1. Enabling Custom Modes
Zoo Code reads `.roomodes` in the workspace root automatically:
1. Open your target project in VS Code.
2. Look at the Zoo Code chat panel in the sidebar.
3. Click the **Mode Selection Dropdown** (directly under the chat input box).
4. You should see the custom modes (`SDD Brainstormer`, `SDD Critic`, etc.) listed there. 
5. Select the mode corresponding to your current pipeline stage.
*Note: If the modes do not appear, make sure you have the workspace directory open as your primary VS Code root directory.*

### 2. Workspace MCP Server Auto-Configuration
The `setup.sh` script automatically creates `.roo/mcp.json` in the target project root, pointing to your compiled MCP server. 
* No manual configuration is required in VS Code. Zoo Code will automatically load the workspace-level MCP server on start.
* If you need to edit these settings manually, you can edit `.roo/mcp.json` directly in the target project root.

---

## How It Works: The Custom Agent Profiles

Once configured, the developer's agent switches roles to enforce stage boundaries:

| Mode | Slug | Permitted Tools | Core Stage | Purpose |
|---|---|---|---|---|
| **SDD Brainstormer** | `sdd-brainstorming` | read, edit, command, browser, mcp | Stage 01 / 01b | Ingest requirements, score confidence, and write initial specifications. |
| **SDD Critic** | `sdd-critic` | read, edit, mcp (No execution) | Stage 02 | Hardens specs (Red Team) — detects missing edge cases, resource limits, and loops. |
| **SDD Planner** | `sdd-planner` | read, edit, mcp | Stage 04 | Converts specifications into granular, sequenced task checklists in `IMPLEMENTATION_PHASES.md`. |
| **SDD Coder** | `sdd-builder` | read, edit, command, mcp | Stage 05 | Implements code using strict Test-Driven Development (TDD) and development swarms. |
| **SDD QA & Verifier** | `sdd-qa` | read, edit, command, browser, mcp | Stage 06 / 07 | Performs Visual Acceptance Testing (VAT) and enforces completion verification. |

---

## Developing the Custom MCP Server

The `mcp-server/` folder contains a Node.js TypeScript project utilizing the official `@modelcontextprotocol/sdk`. This server can be extended to supply agents with custom tools that enforce workflow compliance at the platform layer.

### 1. Build the MCP Server
Typically, the `setup.sh` script will build this for you automatically when run. If you need to build it manually:
```bash
cd mcp-server
npm install
npm run build
```

### 2. Register with Zoo Code
When you run `./setup.sh <target-project>`, it will automatically configure the server for that workspace by creating `.roo/mcp.json`.

If you prefer to configure it globally so it is active across all workspaces on your machine, copy the config block from `.roo/mcp.json` and paste it into your global Zoo Code settings (Gear Icon -> Edit MCP Settings):

```json
{
  "mcpServers": {
    "sdd-enterprise-tools": {
      "command": "node",
      "args": ["/absolute/path/to/your/checked-out/zoo-sdd/mcp-server/build/index.js"],
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

---

## Drift & Compliance Checking

The template includes a self-contained drift validator to verify that the project's specification matches the implementation:

```bash
# Run validation check in a workspace target repo
./specs/.sdd/scripts/validate-icm-sync.sh
```
