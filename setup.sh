#!/bin/bash

# Exit on error
set -e

# Resolve script directory to absolute path
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

echo "============================================="
echo "  Zoo SDD Workspace Template Bootstrapper  "
echo "============================================="

# Help instructions
show_help() {
    echo "Usage: ./setup.sh <target-project-directory>"
    echo ""
    echo "Example: ./setup.sh /path/to/my-new-project"
    exit 1
}

# Check if target directory is provided
if [ -z "$1" ]; then
    show_help
fi

TARGET_DIR="$1"

if [ ! -d "$TARGET_DIR" ]; then
    echo "Target directory does not exist. Creating directory: $TARGET_DIR"
    mkdir -p "$TARGET_DIR"
fi

# Resolve target directory to absolute path
TARGET_DIR=$(cd "$TARGET_DIR" && pwd)

echo "Target project directory: $TARGET_DIR"

# Copy template files
echo "Copying SDD Workspace files..."
cp -r "$SCRIPT_DIR/specs" "$TARGET_DIR/"
cp "$SCRIPT_DIR/.cursorrules" "$TARGET_DIR/"
cp "$SCRIPT_DIR/CLAUDE.md" "$TARGET_DIR/"

# Copy Zoo Code modes config
echo "Configuring Zoo Code custom modes..."
if [ -f "$TARGET_DIR/.roomodes" ]; then
    echo "Warning: .roomodes already exists in target directory."
    read -p "Overwrite existing .roomodes? [y/N]: " confirm
    if [[ "$confirm" =~ ^[Yy]$ ]]; then
        cp "$SCRIPT_DIR/.roomodes" "$TARGET_DIR/.roomodes"
        echo "Overwrote .roomodes."
    else
        echo "Skipped .roomodes configuration. Please manually merge the modes from this template."
    fi
else
    cp "$SCRIPT_DIR/.roomodes" "$TARGET_DIR/.roomodes"
    echo "Created .roomodes."
fi

# Make scripts executable in the target directory
chmod +x "$TARGET_DIR/specs/.sdd/scripts/"*.sh || true

# Check if MCP server is built, if not, compile it
MCP_PATH="$SCRIPT_DIR/mcp-server/build/index.js"
if [ ! -f "$MCP_PATH" ]; then
    echo "MCP server build not found. Building MCP server now..."
    (cd "$SCRIPT_DIR/mcp-server" && npm install && npm run build)
fi

# Configure local workspace MCP settings in .roo/mcp.json
echo "Configuring workspace MCP settings..."
mkdir -p "$TARGET_DIR/.roo"
WRITE_MCP=true
if [ -f "$TARGET_DIR/.roo/mcp.json" ]; then
    echo "Warning: .roo/mcp.json already exists in target directory."
    read -p "Overwrite existing .roo/mcp.json? [y/N]: " confirm
    if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
        WRITE_MCP=false
        echo "Skipped .roo/mcp.json configuration. Please manually configure the MCP server."
    fi
fi

if [ "$WRITE_MCP" = true ]; then
    cat <<EOF > "$TARGET_DIR/.roo/mcp.json"
{
  "mcpServers": {
    "sdd-enterprise-tools": {
      "command": "node",
      "args": ["$MCP_PATH"],
      "disabled": false,
      "autoApprove": []
    }
  }
}
EOF
    echo "Created .roo/mcp.json."
fi

echo "============================================="
echo "  Installation Successful!                  "
echo "============================================="
echo "Next Steps:"
echo "1. Open the project in VS Code with Zoo Code installed."
echo "2. Switch to the 'SDD Brainstormer' mode to begin."
echo "3. Run your new drift validator to ensure files align:"
echo "   ./specs/.sdd/scripts/validate-icm-sync.sh"
echo "4. The SDD MCP server is registered automatically in the workspace!"
echo "   (Settings are loaded from local .roo/mcp.json)"
echo "============================================="
