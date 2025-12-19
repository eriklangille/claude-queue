# Claude Queue

Multi-table Claude Code sessions like online poker. Get notified when Claude is waiting for your input and quickly switch between sessions.

## How it works

1. When Claude finishes responding, the tab title changes to `⏳{session_id}` and the session is added to a queue
2. A Raycast menu bar shows the count of waiting sessions
3. Press a hotkey to instantly switch to the next waiting session
4. When you respond, the session is removed from the queue

## Requirements

- macOS
- [Ghostty](https://ghostty.org/) terminal
- [Raycast](https://raycast.com/)
- [Claude Code](https://claude.ai/code)

## Installation

```bash
./install.sh
```

Then:
1. Start the Raycast extension dev server:
   ```bash
   cd ~/raycast-extensions/claude-queue && npm run dev &
   ```
2. In Raycast, search "Import Extension" and select `~/raycast-extensions/claude-queue`
3. Go to Raycast Settings → Extensions → Claude Queue
   - Set a hotkey for "Next Claude Session" (e.g., `Ctrl+Shift+N`)
4. Grant permissions:
   - System Settings → Privacy & Security → Automation
   - Enable "System Events" for Raycast
5. Restart any running Claude Code sessions

## After Reboot

The dev server needs to be restarted after reboot:
```bash
cd ~/raycast-extensions/claude-queue && npm run dev &
```

## Usage

1. Open multiple Claude Code sessions in Ghostty tabs
2. Work in one session while others respond
3. Menu bar shows count of waiting sessions
4. Press your hotkey to jump to the next waiting session

## Files

```
~/.claude-queue              # Queue file (session_id:timestamp:tab_title)
~/.cache/claude-queue/       # Cache directory for AppleScript
~/.local/bin/claude-queue-add    # Hook script (Stop event)
~/.local/bin/claude-queue-remove # Hook script (PreToolUse event)
```

## How the hooks work

- **Stop hook**: Fires when Claude finishes responding. Sets the tab title to `⏳{session_id}` and adds to queue.
- **PreToolUse hook**: Fires when you respond. Removes the session from the queue.

## Troubleshooting

### "Tab not found"
The tab was renamed or closed. The queue entry will be cleared.

### "Not authorized to send Apple events"
Grant Raycast permission in System Settings → Privacy & Security → Automation → Enable "System Events".

### Sessions not appearing in queue
Restart Claude Code sessions to pick up the new hooks.
