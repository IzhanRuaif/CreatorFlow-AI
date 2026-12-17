import type { AxiosAdapter } from "axios";
type FileEntry = { name: string; id: string; file: File; pages: string[] };
const files: FileEntry[] = [];
const profile = {
  name: "Demo workspace",
  email: "demo@example.com",
  enabled: false,
};
let history: any[] = [];
let next = 1;

async function parse(file: File) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = pdf.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise;
    if (doc.numPages > 100) throw Error();
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      pages.push(
        content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .trim(),
      );
      page.cleanup();
    }
    if (!pages.some(Boolean)) throw Error();
    return pages;
  } finally {
    await task.destroy();
  }
}

function search(file: FileEntry, prompt: string) {
  const words =
    prompt
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu)
      ?.filter((w) => w.length > 2) ?? [];
  const matches = file.pages
    .map((page, i) => {
      const lower = page.toLowerCase();
      const hits = words.map((w) => lower.indexOf(w)).filter((i) => i >= 0);
      const start = Math.max(0, Math.min(...hits, page.length) - 120);
      return {
        score: hits.length,
        text:
          "Page " +
          (i + 1) +
          " · " +
          page.slice(
            prompt === "overview" ? 0 : start,
            prompt === "overview" ? 480 : start + 480,
          ),
      };
    })
    .filter((x) => x.score || prompt === "overview")
    .sort((a, b) => b.score - a.score);
  return (
    file.name +
    "\n" +
    (matches
      .slice(0, 4)
      .map((x) => x.text)
      .join("\n\n") || "No matches. Try a keyword or overview.")
  );
}
function draft(kind: string, topic: string, tone: string) {
  const title = topic.replace(/[.!?]+$/, "");
  const formats: Record<string, string> = {
    "Blog ideas": [
      "A beginner’s guide to ",
      "Five common mistakes with ",
      "What I learned in 30 days of ",
      "A practical checklist for ",
      "How to get started on a budget with ",
    ]
      .map((lead, i) => i + 1 + ". " + lead + title)
      .join("\n\n"),
    "LinkedIn post":
      title +
      "\n\nHere’s the challenge we faced: [challenge].\n\nWe tried [approach] and learned [lesson].\n\nWhat would you try next?",
    "Product description":
      title +
      "\n\nBuilt for [audience], this helps you [goal].\n\n• [Feature] saves [time].\n• [Feature] improves [outcome].\n\n[Call to action]",
    "Email draft":
      "Subject: " +
      title +
      "\n\n" +
      (tone === "Casual" ? "Hey" : "Hello") +
      " [Name],\n\n" +
      topic +
      "\n\nCould you confirm the next steps by [date]?\n\nThanks,\n[Your name]",
  };
  return "Demo template · " + tone + "\n\n" + formats[kind];
}

// This adapter never sends files or prompts to a server.
export const demo: AxiosAdapter = async (config) => {
  const path = config.url || "";
  const body =
    typeof config.data === "string" ? JSON.parse(config.data) : config.data;
  const ok = (data: unknown) => ({
    data,
    config,
    status: 200,
    statusText: "OK",
    headers: {},
  });
  if (path === "/profile") {
    if (body?.name?.trim()) profile.name = body.name.trim();
    return ok({ ...profile });
  }
  if (path === "/history") return ok([...history]);
  if (path.startsWith("/history/")) {
    history = history.filter((row) => row.id !== Number(path.split("/")[2]));
    return ok({});
  }
  if (path === "/documents") {
    if (!body) return ok([...files]);
    const file = body.get("file") as File;
    try {
      const item = {
        name: file.name,
        id: crypto.randomUUID(),
        file,
        pages: await parse(file),
      };
      files.unshift(item);
      return ok(item);
    } catch {
      throw {
        response: {
          data: {
            detail:
              "Use an unencrypted, text-based PDF up to 100 pages in a recent browser.",
          },
        },
      };
    }
  }
  const primary = files.find((f) => f.id === path.split("/")[2]);
  if (primary && path.endsWith("/download")) return ok(primary.file);
  const selected = files.filter(
    (f) => f === primary || body.additional?.includes(f.id),
  );
  const row = {
    id: next++,
    created: new Date().toISOString(),
    document: primary?.id ?? null,
    prompt: body.prompt,
    kind: primary ? selected.map((f) => f.name).join(" + ") : body.kind,
    result: primary
      ? selected.map((f) => search(f, body.prompt)).join("\n\n")
      : draft(body.kind, body.prompt, body.tone),
  };
  history.unshift(row);
  return ok(row);
};
