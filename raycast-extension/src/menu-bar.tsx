import { MenuBarExtra, showHUD, Icon } from "@raycast/api";
import { useEffect, useState } from "react";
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

function focusSession(entry?: QueueEntry, allEntries?: QueueEntry[]) {
  try {
    if (entry && allEntries) {
      const queue = allEntries.filter((e) => e.sessionId !== entry.sessionId);
      const newContent = queue.map((e) => `${e.sessionId}:${e.timestamp}:${e.tabTitle}`).join("\n");
      writeFileSync(QUEUE_FILE, newContent);
    }

    if (entry && entry.tabTitle && entry.tabTitle !== "unknown") {
      if (focusTab(entry.tabTitle)) {
        showHUD(`Focused: ${entry.tabTitle}`);
      } else {
        execSync(`osascript -e 'tell application "Ghostty" to activate'`);
        showHUD("Tab not found, activated Ghostty");
      }
    } else {
      execSync(`osascript -e 'tell application "Ghostty" to activate'`);
      showHUD("Focused Ghostty");
    }
  } catch {
    showHUD("Failed to focus session");
  }
}

function formatTime(timestamp: number): string {
  const seconds = Math.floor(Date.now() / 1000 - timestamp);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}

function truncateTitle(title: string, maxLen: number = 30): string {
  if (title.length <= maxLen) return title;
  return title.slice(0, maxLen - 1) + "…";
}

export default function Command() {
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setQueue(parseQueue());
    setIsLoading(false);
  }, []);

  const count = queue.length;
  const title = count > 0 ? `${count}` : undefined;

  return (
    <MenuBarExtra icon="command-icon.png" title={title} isLoading={isLoading} tooltip="Claude Queue">
      {count === 0 ? (
        <MenuBarExtra.Item title="No sessions waiting" icon={Icon.CheckCircle} />
      ) : (
        <>
          <MenuBarExtra.Item
            title={`Focus Next (${count} waiting)`}
            icon={Icon.ArrowRight}
            shortcut={{ modifiers: ["cmd"], key: "return" }}
            onAction={() => {
              focusSession(queue[0], queue);
              setQueue(queue.slice(1));
            }}
          />
          <MenuBarExtra.Separator />
          <MenuBarExtra.Section title="Waiting Sessions">
            {queue.map((entry) => (
              <MenuBarExtra.Item
                key={entry.sessionId}
                title={truncateTitle(entry.tabTitle || "Unknown")}
                subtitle={formatTime(entry.timestamp)}
                icon={Icon.Terminal}
                onAction={() => {
                  focusSession(entry, queue);
                  setQueue(queue.filter((e) => e.sessionId !== entry.sessionId));
                }}
              />
            ))}
          </MenuBarExtra.Section>
          <MenuBarExtra.Separator />
          <MenuBarExtra.Item
            title="Clear Queue"
            icon={Icon.Trash}
            shortcut={{ modifiers: ["cmd", "shift"], key: "backspace" }}
            onAction={() => {
              writeFileSync(QUEUE_FILE, "");
              setQueue([]);
              showHUD("Queue cleared");
            }}
          />
        </>
      )}
    </MenuBarExtra>
  );
}
