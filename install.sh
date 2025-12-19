#!/bin/bash
set -e

echo "Installing Claude Queue..."

# Create directories
mkdir -p ~/.local/bin
mkdir -p ~/.cache/claude-queue

# Install hook scripts
cp scripts/claude-queue-add ~/.local/bin/
cp scripts/claude-queue-remove ~/.local/bin/
chmod +x ~/.local/bin/claude-queue-add
chmod +x ~/.local/bin/claude-queue-remove

echo "✓ Hook scripts installed to ~/.local/bin/"

# Create queue file
touch ~/.claude-queue

# Update Claude settings
SETTINGS_FILE=~/.claude/settings.json

if [ -f "$SETTINGS_FILE" ]; then
    # Check if hooks already exist
    if grep -q '"Stop"' "$SETTINGS_FILE" 2>/dev/null; then
        echo "⚠ Claude hooks already configured in $SETTINGS_FILE"
        echo "  Please verify the hooks are set correctly."
    else
        echo "⚠ Please manually add hooks to $SETTINGS_FILE:"
        echo ""
        cat << 'HOOKS'
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/bin/claude-queue-add"
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/bin/claude-queue-remove"
          }
        ]
      }
    ]
  }
HOOKS
    fi
else
    echo "Creating $SETTINGS_FILE with hooks..."
    mkdir -p ~/.claude
    cat > "$SETTINGS_FILE" << 'EOF'
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/bin/claude-queue-add"
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/bin/claude-queue-remove"
          }
        ]
      }
    ]
  }
}
EOF
    echo "✓ Created $SETTINGS_FILE"
fi

# Install Raycast extension
echo ""
echo "Installing Raycast extension..."
RAYCAST_DIR=~/raycast-extensions/claude-queue

if [ -d "$RAYCAST_DIR" ]; then
    echo "⚠ Raycast extension already exists at $RAYCAST_DIR"
    echo "  Updating..."
    cp -r raycast-extension/* "$RAYCAST_DIR/"
else
    mkdir -p ~/raycast-extensions
    cp -r raycast-extension "$RAYCAST_DIR"
fi

cd "$RAYCAST_DIR"
npm install
npm run build
echo "✓ Raycast extension built"

echo ""
echo "═══════════════════════════════════════════════════════"
echo "Installation complete!"
echo ""
echo "Next steps:"
echo "1. In Raycast, search 'Import Extension'"
echo "   - Select folder: ~/raycast-extensions/claude-queue"
echo "2. Go to Raycast Settings → Extensions → Claude Queue"
echo "   - Set a hotkey for 'Next Claude Session'"
echo "3. Grant permissions:"
echo "   - System Settings → Privacy & Security → Automation"
echo "   - Enable 'System Events' for Raycast"
echo "4. Restart any running Claude Code sessions"
echo "═══════════════════════════════════════════════════════"
