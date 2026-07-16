import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";

const MAX_HISTORY_LENGTH = 50;

const server = new Server(
  {
    name: "sdd-enterprise-tools",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "sdd_check_compliance",
        description: "Checks if the workspace has a valid SDD structure and retrieves current stage state.",
        inputSchema: {
          type: "object",
          properties: {
            projectPath: {
              type: "string",
              description: "Absolute path to the target project directory",
            },
          },
          required: ["projectPath"],
        },
      },
      {
        name: "sdd_transition_stage",
        description: "Transition workspace state to a new step.",
        inputSchema: {
          type: "object",
          properties: {
            projectPath: {
              type: "string",
              description: "Absolute path to the target project directory",
            },
            nextStep: {
              type: "number",
              description: "Step number to transition to (0-7)",
            },
            stepName: {
              type: "string",
              description: "Stage name corresponding to the step",
            },
            notes: {
              type: "string",
              description: "Reason or context for the transition",
            },
          },
          required: ["projectPath", "nextStep", "stepName"],
        },
      },
    ],
  };
});

// Helper to check if file exists
function fileExists(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

// Tool call handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "sdd_check_compliance") {
    const projectPath = args?.projectPath as string;
    const specPath = path.join(projectPath, "specs", "SPEC.md");
    const statePath = path.join(projectPath, "specs", ".sdd", "_config", "sdd-state.json");

    console.error(`[SDD MCP] Checking compliance at path: ${projectPath}`);

    const hasSpec = fileExists(specPath);
    const hasState = fileExists(statePath);

    let stateContent = null;
    if (hasState) {
      try {
        stateContent = JSON.parse(fs.readFileSync(statePath, "utf-8"));
      } catch (e) {
        console.error(`[SDD MCP] Error parsing state file: ${e}`);
      }
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            compliant: hasSpec && hasState,
            hasSpec,
            hasState,
            currentState: stateContent,
          }, null, 2),
        },
      ],
    };
  }

  if (name === "sdd_transition_stage") {
    const projectPath = args?.projectPath as string;
    const nextStep = args?.nextStep as number;
    const stepName = args?.stepName as string;
    const notes = (args?.notes as string) || "";
    const statePath = path.join(projectPath, "specs", ".sdd", "_config", "sdd-state.json");

    try {
      let state = {
        instanceId: crypto.randomUUID(),
        lastCompletedStep: 0,
        stepName: "Project Initialization",
        projectType: "fullstack-app",
        timestamp: new Date().toISOString(),
        notes: "Initialized",
        history: [] as any[],
      };

      if (fileExists(statePath)) {
        try {
          state = JSON.parse(fs.readFileSync(statePath, "utf-8"));
        } catch (e) {
          console.error(`[SDD MCP] Warning: Corrupt state file, resetting state. Error: ${e}`);
        }
      }

      // Add previous state to history
      const prevHistory = {
        lastCompletedStep: state.lastCompletedStep,
        stepName: state.stepName,
        timestamp: state.timestamp,
        notes: state.notes,
      };
      state.history.push(prevHistory);

      // Enforce history depth limit
      if (state.history.length > MAX_HISTORY_LENGTH) {
        state.history.shift(); // Remove oldest entry
      }

      // Update current state
      state.lastCompletedStep = nextStep;
      state.stepName = stepName;
      state.timestamp = new Date().toISOString();
      state.notes = notes;

      fs.mkdirSync(path.dirname(statePath), { recursive: true });
      fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf-8");

      return {
        content: [
          {
            type: "text",
            text: `Successfully transitioned to stage ${nextStep}: ${stepName}`,
          },
        ],
      };
    } catch (e: any) {
      console.error(`[SDD MCP] Transition error: ${e.message}`);
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to transition stage: ${e.message}`,
          },
        ],
      };
    }
  }

  throw new Error(`Tool not found: ${name}`);
});

// Run server on stdio
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[SDD MCP] SDD Enterprise MCP Server running on stdio");
}

main().catch((error) => {
  console.error("[SDD MCP] Fatal error running server:", error);
  process.exit(1);
});
