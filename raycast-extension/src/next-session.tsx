import { showHUD } from "@raycast/api";
import { execSync } from "child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import { homedir } from "os";

interface QueueEntry {
  sessionId: string;
  timestamp: number;
  tabTitle: string;
}

const QUEUE_FILE = `${homedir()}/.claude-queue`;
const CACHE_DIR = `${homedir()}/.cache/claude-queue`;

function parseQueue(): QueueEntry[] {
  if (!existsSync(QUEUE_FILE)) return [];

  const content = readFileSync(QUEUE_FILE, "utf-8").trim();
  if (!content) return [];

  return content
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const parts = line.split(":");
      const sessionId = parts[0];
      const timestamp = parseInt(parts[1]);
      const tabTitle = parts.slice(2).join(":");
      return { sessionId, timestamp, tabTitle };
    });
}

function focusTab(tabTitle: string): boolean {
  const script = `
tell application "Ghostty" to activate
delay 0.1
tell application "System Events"
  tell process "Ghostty"
    repeat with w in (get every window)
      try
        tell tab group "tab bar" of w
          click radio button "${tabTitle}"
          return "clicked"
        end tell
      end try
    end repeat
  end tell
end tell
return "not found"
`;

  try {
    mkdirSync(CACHE_DIR, { recursive: true });
    const scriptFile = `${CACHE_DIR}/focus.scpt`;
    writeFileSync(scriptFile, script);
    const result = execSync(`osascript ${scriptFile}`).toString().trim();
    return result === "clicked";
  } catch {
    return false;
  }
}

export default async function Command() {
  const queue = parseQueue();

  if (queue.length === 0) {
    await showHUD("No sessions waiting");
    return;
  }

  const entry = queue[0];
  const remaining = queue.slice(1);

  // Update queue file
  const newContent = remaining.map((e) => `${e.sessionId}:${e.timestamp}:${e.tabTitle}`).join("\n");
  writeFileSync(QUEUE_FILE, newContent);

  // Focus the tab
  if (entry.tabTitle && entry.tabTitle !== "unknown") {
    if (focusTab(entry.tabTitle)) {
      const remainingCount = remaining.length;
      if (remainingCount > 0) {
        await showHUD(`${entry.tabTitle} (${remainingCount} remaining)`);
      } else {
        await showHUD(`${entry.tabTitle} (queue empty)`);
      }
    } else {
      execSync(`osascript -e 'tell application "Ghostty" to activate'`);
      await showHUD("Tab not found, activated Ghostty");
    }
  } else {
    execSync(`osascript -e 'tell application "Ghostty" to activate'`);
    await showHUD("Focused Ghostty");
  }
}
