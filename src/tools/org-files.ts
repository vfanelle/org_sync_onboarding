import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const expandPath = (p: string) => p.replace(/^~/, os.homedir());

const getOrgDir = () => expandPath(process.env.ORG_DIR || "~/org");

// Valid org-mode states for this workflow
// Note: Items can also have NO state (just a heading)
export const OrgState = z.enum([
  "TODO",        // Not started
  "IN-PROGRESS", // Currently working on
  "WAITING",     // Blocked on someone/something
  "REVIEW",      // In review (PR submitted, awaiting feedback)
  "DONE",        // Completed
  "CANCELLED",   // Won't do
]);
export type OrgStateType = z.infer<typeof OrgState>;

// Known TODO keywords - used to detect if first word is a state or part of title
const KNOWN_STATES = new Set([
  "TODO", "DONE", "IN-PROGRESS", "WAITING", "REVIEW", "CANCELLED",
  // Common alternatives people use
  "NEXT", "STARTED", "BLOCKED", "HOLD", "SOMEDAY", "CANCELED",
]);

// Org-mode date format: "YYYY-MM-DD Day" or "YYYY-MM-DD Day HH:MM"
// Examples: "2026-01-26 Mon", "2026-01-26 Mon 10:00", "2026-01-26 Mon 10:00-11:00"
const OrgDate = z
  .string()
  .describe("Org date format: 'YYYY-MM-DD Day' or 'YYYY-MM-DD Day HH:MM' (e.g., '2026-01-26 Mon' or '2026-01-26 Mon 10:00')");

// Schema for an org item
const OrgItemSchema = z.object({
  title: z.string(),
  state: OrgState.default("TODO"),
  tags: z.array(z.string()).default([]),
  scheduled: OrgDate.optional(),
  deadline: OrgDate.optional(),
  properties: z.record(z.string()).default({}),
  body: z.string().optional(),
});

type OrgItem = z.infer<typeof OrgItemSchema>;

// Parsed org item with position info for updates
// Note: state is optional (plain headings) and string (may be custom states)
interface ParsedOrgItem {
  title: string;
  state?: string; // Optional - plain headings have no state
  tags: string[];
  scheduled?: string;
  deadline?: string;
  properties: Record<string, string>;
  body?: string;
  startLine: number;
  endLine: number;
  rawText: string;
}

/**
 * Parse org file content into structured items
 */
function parseOrgFile(content: string): ParsedOrgItem[] {
  const lines = content.split("\n");
  const items: ParsedOrgItem[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Match heading: * [STATE] Title :tags:
    // State is optional - if first word isn't a known state, it's part of the title
    const headingMatch = line.match(/^\* (.+?)(?:\s+:([^:]+(?::[^:]+)*):)?\s*$/);
    if (headingMatch) {
      const startLine = i;
      const fullTitle = headingMatch[1].trim();
      const tags = headingMatch[2] ? headingMatch[2].split(":").filter(Boolean) : [];

      // Check if first word is a known state
      const firstWord = fullTitle.split(/\s+/)[0];
      let state: string | undefined;
      let title: string;

      if (KNOWN_STATES.has(firstWord)) {
        state = firstWord;
        title = fullTitle.slice(firstWord.length).trim();
      } else {
        state = undefined;
        title = fullTitle;
      }

      let scheduled: string | undefined;
      let deadline: string | undefined;
      const properties: Record<string, string> = {};
      const bodyLines: string[] = [];

      i++;

      // Parse SCHEDULED/DEADLINE
      while (i < lines.length && !lines[i].startsWith("*")) {
        const scheduledMatch = lines[i].match(/^SCHEDULED:\s*<([^>]+)>/);
        const deadlineMatch = lines[i].match(/^DEADLINE:\s*<([^>]+)>/);

        if (scheduledMatch) {
          scheduled = scheduledMatch[1];
          i++;
          continue;
        }
        if (deadlineMatch) {
          deadline = deadlineMatch[1];
          i++;
          continue;
        }

        // Parse properties drawer
        if (lines[i].trim() === ":PROPERTIES:") {
          i++;
          while (i < lines.length && lines[i].trim() !== ":END:") {
            const propMatch = lines[i].match(/^:([^:]+):\s*(.+)$/);
            if (propMatch) {
              properties[propMatch[1]] = propMatch[2];
            }
            i++;
          }
          i++; // skip :END:
          continue;
        }

        // Everything else is body (until next heading)
        if (lines[i].startsWith("*")) break;
        bodyLines.push(lines[i]);
        i++;
      }

      // Trim empty lines from body
      while (bodyLines.length > 0 && bodyLines[0].trim() === "") bodyLines.shift();
      while (bodyLines.length > 0 && bodyLines[bodyLines.length - 1].trim() === "") bodyLines.pop();

      const endLine = i - 1;
      const rawText = lines.slice(startLine, endLine + 1).join("\n");

      items.push({
        title,
        state,
        tags,
        scheduled,
        deadline,
        properties,
        body: bodyLines.length > 0 ? bodyLines.join("\n") : undefined,
        startLine,
        endLine,
        rawText,
      });
    } else {
      i++;
    }
  }

  return items;
}

/**
 * Find an item by SYNC_ID or any property value
 */
function findItemByProperty(
  items: ParsedOrgItem[],
  propertyName: string,
  propertyValue: string
): ParsedOrgItem | undefined {
  return items.find((item) => item.properties[propertyName] === propertyValue);
}

/**
 * Find an item by searching across multiple properties (for linked refs)
 */
function findItemByAnyRef(
  items: ParsedOrgItem[],
  refValue: string,
  searchProperties = ["SYNC_ID", "LINKED_PR", "LINKED_LINEAR", "LINKED_ISSUE"]
): ParsedOrgItem | undefined {
  return items.find((item) =>
    searchProperties.some((prop) => item.properties[prop] === refValue)
  );
}

// Input type for orgItemToString - state is optional
interface OrgItemInput {
  title: string;
  state?: string; // Optional - plain headings have no state
  tags: string[];
  scheduled?: string;
  deadline?: string;
  properties: Record<string, string>;
  body?: string;
}

function orgItemToString(item: OrgItemInput): string {
  const lines: string[] = [];

  // Header line with optional state, title, and tags
  const tagStr = item.tags.length > 0 ? ` :${item.tags.join(":")}:` : "";
  const stateStr = item.state ? `${item.state} ` : "";
  lines.push(`* ${stateStr}${item.title}${tagStr}`);

  // Scheduling
  if (item.scheduled) {
    lines.push(`SCHEDULED: <${item.scheduled}>`);
  }
  if (item.deadline) {
    lines.push(`DEADLINE: <${item.deadline}>`);
  }

  // Properties drawer
  if (Object.keys(item.properties).length > 0) {
    lines.push(":PROPERTIES:");
    for (const [key, value] of Object.entries(item.properties)) {
      lines.push(`:${key}: ${value}`);
    }
    lines.push(":END:");
  }

  // Body
  if (item.body) {
    lines.push(item.body);
  }

  return lines.join("\n");
}

export const readOrgFile = createTool({
  id: "read_org_file",
  description: "Read the contents of an org-mode file",
  inputSchema: z.object({
    filename: z
      .string()
      .describe(
        "The filename relative to the org directory (e.g., 'inbox.org', 'days/2026-01-26.org')"
      ),
  }),
  outputSchema: z.object({
    content: z.string(),
    exists: z.boolean(),
  }),
  execute: async ({ filename }) => {
    console.log("[readOrgFile] Called with:", { filename });
    const filepath = path.join(getOrgDir(), filename);
    if (!fs.existsSync(filepath)) {
      console.log("[readOrgFile] File not found:", filepath);
      return { content: "", exists: false };
    }
    console.log("[readOrgFile] Reading:", filepath);
    return { content: fs.readFileSync(filepath, "utf-8"), exists: true };
  },
});

export const writeOrgFile = createTool({
  id: "write_org_file",
  description: "Write content to an org-mode file (creates directories if needed)",
  inputSchema: z.object({
    filename: z.string().describe("The filename relative to the org directory"),
    content: z.string().describe("The full content to write to the file"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    path: z.string(),
  }),
  execute: async ({ filename, content }) => {
    console.log("[writeOrgFile] Called with:", { filename, contentLength: content?.length });
    const filepath = path.join(getOrgDir(), filename);
    console.log("[writeOrgFile] Writing to:", filepath);
    const dir = path.dirname(filepath);

    if (!fs.existsSync(dir)) {
      console.log("[writeOrgFile] Creating directory:", dir);
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filepath, content);
    console.log("[writeOrgFile] Success!");
    return { success: true, path: filepath };
  },
});

export const appendOrgItem = createTool({
  id: "append_org_item",
  description:
    "Append a TODO item to an org file. Skips if SYNC_ID already exists (deduplication).",
  inputSchema: z.object({
    filename: z.string().describe("The filename relative to the org directory"),
    title: z.string().describe("The TODO item title"),
    state: OrgState.default("TODO").describe("Item state: TODO, IN-PROGRESS, WAITING, REVIEW, DONE, CANCELLED"),
    tags: z.array(z.string()).default([]).describe("Tags for the item (e.g., ['pr', 'review'])"),
    scheduled: OrgDate.optional().describe("When to work on it (e.g., '2026-01-26 Mon 10:00')"),
    deadline: OrgDate.optional().describe("Hard deadline (e.g., '2026-01-28 Wed')"),
    properties: z
      .record(z.string())
      .default({})
      .describe("Properties like SYNC_ID, SYNC_URL, SYNC_SOURCE, LINKED_PR, LINKED_LINEAR"),
    body: z.string().optional().describe("Body text/description for the item"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    skipped: z.boolean(),
  }),
  execute: async ({ filename, title, state, tags, scheduled, deadline, properties, body }) => {
    console.log("[appendOrgItem] Called with:", { filename, title, state });
    const filepath = path.join(getOrgDir(), filename);
    console.log("[appendOrgItem] Appending to:", filepath);
    const dir = path.dirname(filepath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    let existingContent = "";
    if (fs.existsSync(filepath)) {
      existingContent = fs.readFileSync(filepath, "utf-8");
    }

    // Check for duplicate SYNC_ID
    const syncId = properties?.SYNC_ID;
    if (syncId && existingContent.includes(`:SYNC_ID: ${syncId}`)) {
      return {
        success: true,
        message: `Skipped (duplicate SYNC_ID: ${syncId})`,
        skipped: true,
      };
    }

    const item: OrgItem = {
      title,
      state: state || "TODO",
      tags: tags || [],
      scheduled,
      deadline,
      properties: properties || {},
      body,
    };

    const itemStr = orgItemToString(item);
    console.log("[appendOrgItem] Writing item:\n", itemStr);
    fs.appendFileSync(filepath, "\n" + itemStr + "\n");
    console.log("[appendOrgItem] Success!");

    return {
      success: true,
      message: `Added: ${title}`,
      skipped: false,
    };
  },
});

export const listOrgFiles = createTool({
  id: "list_org_files",
  description: "List all org files in the org directory",
  inputSchema: z.object({}),
  outputSchema: z.object({
    files: z.array(z.string()),
    orgDir: z.string(),
  }),
  execute: async () => {
    const orgDir = getOrgDir();

    const findOrgFiles = (dir: string, base: string = ""): string[] => {
      const files: string[] = [];
      if (!fs.existsSync(dir)) return files;

      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const relativePath = base ? `${base}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          files.push(...findOrgFiles(path.join(dir, entry.name), relativePath));
        } else if (entry.name.endsWith(".org")) {
          files.push(relativePath);
        }
      }
      return files;
    };

    return {
      files: findOrgFiles(orgDir),
      orgDir,
    };
  },
});

export const findOrgItem = createTool({
  id: "find_org_item",
  description:
    "Find an org item by SYNC_ID or other property. Searches across linked references too (LINKED_PR, LINKED_LINEAR, etc). Use this before creating items to check for duplicates.",
  inputSchema: z.object({
    filename: z.string().describe("The filename to search in (e.g., 'github.org')"),
    syncId: z
      .string()
      .optional()
      .describe("The SYNC_ID to search for (e.g., 'github-pr-123', 'linear-TOO-456')"),
    propertyName: z.string().optional().describe("Custom property name to search by"),
    propertyValue: z.string().optional().describe("Value to match for the custom property"),
    searchLinkedRefs: z
      .boolean()
      .default(true)
      .describe("Also search LINKED_PR, LINKED_LINEAR, etc. for the syncId"),
  }),
  outputSchema: z.object({
    found: z.boolean(),
    item: z
      .object({
        title: z.string(),
        state: z.string().optional(), // Optional - plain headings have no state
        tags: z.array(z.string()),
        scheduled: z.string().optional(),
        deadline: z.string().optional(),
        properties: z.record(z.string()),
        body: z.string().optional(),
      })
      .optional(),
    message: z.string(),
  }),
  execute: async ({ filename, syncId, propertyName, propertyValue, searchLinkedRefs }) => {
    const filepath = path.join(getOrgDir(), filename);

    if (!fs.existsSync(filepath)) {
      return { found: false, message: `File not found: ${filename}` };
    }

    const content = fs.readFileSync(filepath, "utf-8");
    const items = parseOrgFile(content);

    let foundItem: ParsedOrgItem | undefined;

    if (syncId) {
      if (searchLinkedRefs) {
        foundItem = findItemByAnyRef(items, syncId);
      } else {
        foundItem = findItemByProperty(items, "SYNC_ID", syncId);
      }
    } else if (propertyName && propertyValue) {
      foundItem = findItemByProperty(items, propertyName, propertyValue);
    }

    if (foundItem) {
      return {
        found: true,
        item: {
          title: foundItem.title,
          state: foundItem.state,
          tags: foundItem.tags,
          scheduled: foundItem.scheduled,
          deadline: foundItem.deadline,
          properties: foundItem.properties,
          body: foundItem.body,
        },
        message: `Found: ${foundItem.title}`,
      };
    }

    return { found: false, message: "Item not found" };
  },
});

export const updateOrgItem = createTool({
  id: "update_org_item",
  description:
    "Update an existing org item by SYNC_ID. Can change state, add/remove tags, update properties, or append to body.",
  inputSchema: z.object({
    filename: z.string().describe("The filename containing the item"),
    syncId: z.string().describe("The SYNC_ID of the item to update"),
    state: z.string().optional().describe("New state (e.g., 'DONE', 'IN-PROGRESS')"),
    addTags: z.array(z.string()).optional().describe("Tags to add"),
    removeTags: z.array(z.string()).optional().describe("Tags to remove"),
    scheduled: z.string().optional().describe("New scheduled date (or empty string to remove)"),
    deadline: z.string().optional().describe("New deadline (or empty string to remove)"),
    properties: z
      .record(z.string())
      .optional()
      .describe("Properties to add/update (merged with existing)"),
    appendBody: z.string().optional().describe("Text to append to the body"),
    replaceBody: z.string().optional().describe("Text to replace the entire body with"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    found: z.boolean(),
    message: z.string(),
    previousState: z.string().optional(),
  }),
  execute: async ({ filename, syncId, state, addTags, removeTags, scheduled, deadline, properties, appendBody, replaceBody }) => {
    const filepath = path.join(getOrgDir(), filename);

    if (!fs.existsSync(filepath)) {
      return { success: false, found: false, message: `File not found: ${filename}` };
    }

    const content = fs.readFileSync(filepath, "utf-8");
    const items = parseOrgFile(content);
    const foundItem = findItemByAnyRef(items, syncId);

    if (!foundItem) {
      return { success: false, found: false, message: `Item not found: ${syncId}` };
    }

    const previousState = foundItem.state;

    // Apply updates
    if (state) {
      foundItem.state = state;
    }

    if (addTags) {
      for (const tag of addTags) {
        if (!foundItem.tags.includes(tag)) {
          foundItem.tags.push(tag);
        }
      }
    }

    if (removeTags) {
      foundItem.tags = foundItem.tags.filter((t) => !removeTags.includes(t));
    }

    if (scheduled !== undefined) {
      foundItem.scheduled = scheduled || undefined;
    }

    if (deadline !== undefined) {
      foundItem.deadline = deadline || undefined;
    }

    if (properties) {
      foundItem.properties = { ...foundItem.properties, ...properties };
    }

    if (replaceBody !== undefined) {
      foundItem.body = replaceBody || undefined;
    } else if (appendBody) {
      foundItem.body = (foundItem.body || "") + appendBody;
    }

    // Rebuild the file content
    const lines = content.split("\n");
    const newItemText = orgItemToString(foundItem);

    // Replace the old item with the new one
    const before = lines.slice(0, foundItem.startLine).join("\n");
    const after = lines.slice(foundItem.endLine + 1).join("\n");

    const newContent = [before, newItemText, after].filter(Boolean).join("\n");
    fs.writeFileSync(filepath, newContent);

    return {
      success: true,
      found: true,
      message: `Updated: ${foundItem.title}`,
      previousState,
    };
  },
});

export const searchOrgItems = createTool({
  id: "search_org_items",
  description:
    "Search for org items across all files or a specific file. Returns matching items.",
  inputSchema: z.object({
    filename: z.string().optional().describe("Specific file to search (omit to search all)"),
    state: z.string().optional().describe("Filter by state (e.g., 'TODO', 'DONE')"),
    hasTag: z.string().optional().describe("Filter to items with this tag"),
    hasProperty: z.string().optional().describe("Filter to items with this property"),
    titleContains: z.string().optional().describe("Filter to items whose title contains this text"),
  }),
  outputSchema: z.object({
    items: z.array(
      z.object({
        filename: z.string(),
        title: z.string(),
        state: z.string().optional(), // Optional - plain headings have no state
        tags: z.array(z.string()),
        properties: z.record(z.string()),
        syncId: z.string().optional(),
      })
    ),
    count: z.number(),
  }),
  execute: async ({ filename, state, hasTag, hasProperty, titleContains }) => {
    const orgDir = getOrgDir();
    const results: Array<{
      filename: string;
      title: string;
      state?: string; // Optional - plain headings have no state
      tags: string[];
      properties: Record<string, string>;
      syncId?: string;
    }> = [];

    const filesToSearch: string[] = [];

    if (filename) {
      filesToSearch.push(filename);
    } else {
      // Find all org files
      const findOrgFiles = (dir: string, base = ""): string[] => {
        const files: string[] = [];
        if (!fs.existsSync(dir)) return files;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const relativePath = base ? `${base}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            files.push(...findOrgFiles(path.join(dir, entry.name), relativePath));
          } else if (entry.name.endsWith(".org")) {
            files.push(relativePath);
          }
        }
        return files;
      };
      filesToSearch.push(...findOrgFiles(orgDir));
    }

    for (const file of filesToSearch) {
      const filepath = path.join(orgDir, file);
      if (!fs.existsSync(filepath)) continue;

      const content = fs.readFileSync(filepath, "utf-8");
      const items = parseOrgFile(content);

      for (const item of items) {
        // Apply filters
        if (state && item.state !== state) continue;
        if (hasTag && !item.tags.includes(hasTag)) continue;
        if (hasProperty && !(hasProperty in item.properties)) continue;
        if (titleContains && !item.title.toLowerCase().includes(titleContains.toLowerCase())) continue;

        results.push({
          filename: file,
          title: item.title,
          state: item.state,
          tags: item.tags,
          properties: item.properties,
          syncId: item.properties.SYNC_ID,
        });
      }
    }

    return { items: results, count: results.length };
  },
});

export const orgFileTools = {
  readOrgFile,
  writeOrgFile,
  appendOrgItem,
  listOrgFiles,
  findOrgItem,
  updateOrgItem,
  searchOrgItems,
};
