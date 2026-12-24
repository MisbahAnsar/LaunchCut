import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

export type StoryboardInput = {
  url: string;
  title: string;
  description?: string;
  markdown?: string;
  scraped: boolean;
};

export type StoryboardScene = {
  index: number;
  title: string;
  visualPrompt: string;
  motionPrompt: string;
  voiceoverScript: string;
};

export type Storyboard = {
  name: string;
  summary: string;
  scenes: StoryboardScene[];
};

const SCENE_TITLES = ["hook", "product-in-action", "cta"];

const MOTION = [
  "Keycaps paste the link, the name assembles in dot-matrix, then the tagline lands word by word on the beat.",
  "A tilted page card with a tracking box and coordinate tags, then each on-screen line pops in on the beat.",
  "Hard cut to the end card: monogram tile, the name, and the URL pill.",
];

const NAV_WORDS =
  /^(menu|navigation|nav|footer|header|contact( us)?|pricing|blog|faq|faqs|log ?in|sign ?in|sign ?up|home|resources|company|legal|privacy( policy)?|terms( of (service|use))?|cookies?( policy)?|table of contents|contents|readme|license|about( us)?|careers|support|docs|documentation|changelog|community|newsletter|subscribe|follow us|social|links|more|overview|introduction|getting started|installation|install|usage|contributing|credits|acknowledgements|sponsors?)$/i;

function cleanInline(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[*_`~#>|]+/g, "")
    .replace(/\\([^\\])/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'“])/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function clip(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  const cut = text.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.5 ? space : max).replace(/[,;:–—-]+$/, "")}`;
}

function asSentence(text: string): string {
  const trimmed = text.trim().replace(/[,;:–—-]+$/, "");
  if (!trimmed) {
    return "";
  }
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function stripEnd(text: string): string {
  return text.trim().replace(/[.!?,;:]+$/, "");
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function hostOf(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "github.com") {
      const [owner, repo] = parsed.pathname.split("/").filter(Boolean);
      if (owner && repo) {
        return `github.com/${owner}/${repo}`;
      }
    }
    return host;
  } catch {
    return url;
  }
}

function nameFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "github.com") {
      const repo = parsed.pathname.split("/").filter(Boolean)[1];
      if (repo) {
        return repo;
      }
    }
    const label = host.split(".")[0] ?? host;
    return capitalize(label);
  } catch {
    return url;
  }
}

function productName(title: string, url: string): string {
  const host = hostOf(url);
  const raw = title.replace(/\s+/g, " ").trim();
  if (!raw || raw === host || raw === new URL(url).hostname) {
    return nameFromUrl(url);
  }
  const githubRepo = raw.match(/^GitHub - [^/]+\/([^:]+)/);
  if (githubRepo) {
    return githubRepo[1].trim();
  }
  const parts = raw
    .split(/\s[|·•–—-]\s|:\s/)
    .map((part) => part.trim())
    .filter((part) => part && !/^(home|welcome|homepage|official site)$/i.test(part));
  const first = parts[0] ?? raw;
  if (first.length > 32) {
    return nameFromUrl(url);
  }
  return first;
}

function headings(markdown: string): string[] {
  const out: string[] = [];
  for (const line of markdown.split("\n")) {
    const match = line.match(/^\s{0,3}#{1,3}\s+(.+?)\s*#*\s*$/);
    if (match) {
      out.push(cleanInline(match[1]));
    }
  }
  return out;
}

function listItems(markdown: string): string[] {
  const out: string[] = [];
  for (const line of markdown.split("\n")) {
    const match = line.match(/^\s{0,3}[-*+]\s+(.+)$/);
    if (match) {
      out.push(cleanInline(match[1]));
    }
  }
  return out;
}

function paragraphs(markdown: string): string[] {
  return markdown
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !/^(#|[-*+]\s|\d+\.\s|!\[|\||```|>)/.test(block))
    .map(cleanInline)
    .filter((block) => block.length >= 40 && /\s/.test(block));
}

function pickFeatures(markdown: string, exclude: string[]): string[] {
  const seen = new Set(exclude.map((item) => item.toLowerCase()));
  const picked: string[] = [];
  const consider = (candidate: string, min: number, max: number) => {
    const text = stripEnd(candidate);
    const key = text.toLowerCase();
    if (
      text.length < min ||
      text.length > max ||
      seen.has(key) ||
      NAV_WORDS.test(text) ||
      !/[a-z]/i.test(text) ||
      /^[\d\W]+$/.test(text) ||
      /©|copyright|all rights reserved/i.test(text)
    ) {
      return;
    }
    seen.add(key);
    picked.push(capitalize(text));
  };
  for (const heading of headings(markdown)) {
    if (picked.length >= 3) break;
    consider(heading, 4, 48);
  }
  for (const item of listItems(markdown)) {
    if (picked.length >= 3) break;
    consider(item, 8, 52);
  }
  return picked;
}

export function buildStoryboard(input: StoryboardInput): Storyboard {
  const host = hostOf(input.url);
  const name = productName(input.title, input.url);
  const markdown = input.markdown ?? "";
  const description = cleanInline(input.description ?? "").replace(
    /\s*Contribute to \S+ development by creating an account on GitHub\.?/i,
    "",
  );
  const lead = description || paragraphs(markdown)[0] || "";
  const leadSentences = sentences(lead);
  const tagline = leadSentences[0] ? asSentence(clip(leadSentences[0], 110)) : "";
  const titleParts = input.title
    .replace(/\s+/g, " ")
    .split(/\s[|·•–—-]\s|:\s/)
    .map(stripEnd);
  const features = input.scraped
    ? pickFeatures(markdown, [name, stripEnd(input.title), stripEnd(tagline), ...titleParts])
    : [];

  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const selfIntro = tagline.match(new RegExp(`^${escaped} is ((?:a|an|the) .+)$`, "i"));
  const plainIntro = tagline.match(new RegExp(`^${escaped} (is|helps|lets|makes|keeps|gives) (.+)$`, "i"));
  let hookScript: string;
  let hookLine: string;
  if (selfIntro) {
    hookScript = `Meet ${name}, ${selfIntro[1]}`;
    hookLine = capitalize(stripEnd(selfIntro[1]));
  } else if (plainIntro) {
    hookScript = `Meet ${name}. It ${plainIntro[1].toLowerCase()} ${plainIntro[2]}`;
    hookLine = capitalize(stripEnd(`${plainIntro[1]} ${plainIntro[2]}`));
  } else if (tagline) {
    hookScript = `Meet ${name}. ${tagline}`;
    hookLine = stripEnd(tagline);
  } else {
    hookScript = `Meet ${name}. Here is ${host}, in three short scenes.`;
    hookLine = host;
  }
  const hookScreen = [name, hookLine].join("\n");

  let actionScript: string;
  let actionScreen: string;
  if (features.length >= 2) {
    actionScript = clip(
      `Here is what you get. ${features.map(asSentence).join(" ")}`,
      220,
    );
    actionScreen = features.join("\n");
  } else if (leadSentences[1]) {
    const second = asSentence(clip(leadSentences[1], 140));
    actionScript = second;
    actionScreen = stripEnd(clip(leadSentences[1], 60));
  } else {
    actionScript = `Everything starts at ${host}. Open it and look around.`;
    actionScreen = host;
  }

  const ctaScript = `${name}. Try it today at ${host}.`;
  const ctaScreen = `Try ${name}.\n${host}`;

  const summary =
    tagline ||
    (input.scraped
      ? `A three-scene launch reel storyboard for ${host}.`
      : `A three-scene storyboard built from the URL alone.`);

  const scripts = [hookScript, asSentence(actionScript), ctaScript];
  const screens = [hookScreen, actionScreen, ctaScreen];
  return {
    name,
    summary,
    scenes: SCENE_TITLES.map((title, index) => ({
      index,
      title,
      visualPrompt: screens[index],
      motionPrompt: MOTION[index],
      voiceoverScript: scripts[index],
    })),
  };
}

export const writeStoryboard = internalMutation({
  args: {
    projectId: v.id("projects"),
    sceneIndex: v.optional(v.number()),
  },
  handler: async (ctx, { projectId, sceneIndex }) => {
    const project = await ctx.db.get("projects", projectId);
    if (!project) {
      throw new Error("Project not found.");
    }
    if (project.isDemo) {
      throw new Error(
        "Showcase storyboards stay as seeded. Paste a URL to build a new one.",
      );
    }
    const board = buildStoryboard({
      url: project.url,
      title: project.title,
      description: project.description,
      markdown: project.markdown,
      scraped: !project.scrapeError && Boolean(project.markdown || project.description),
    });
    const existing = await ctx.db
      .query("scenes")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .take(12);
    if (sceneIndex !== undefined && existing.length === 3) {
      const scene = existing.find((row) => row.index === sceneIndex);
      const fresh = board.scenes[sceneIndex];
      if (!scene || !fresh) {
        throw new Error("Scene not found.");
      }
      await ctx.db.patch("scenes", scene._id, {
        title: fresh.title,
        visualPrompt: fresh.visualPrompt,
        motionPrompt: fresh.motionPrompt,
        voiceoverScript: fresh.voiceoverScript,
      });
      await ctx.db.insert("jobEvents", {
        projectId,
        sceneId: scene._id,
        source: "convex",
        kind: "scene.rebuilt",
        message: `Rebuilt scene ${sceneIndex + 1} from the stored scrape.`,
        createdAt: Date.now(),
      });
      return board;
    }
    for (const scene of existing) {
      await ctx.db.delete("scenes", scene._id);
    }
    for (const scene of board.scenes) {
      await ctx.db.insert("scenes", {
        projectId,
        ...scene,
        status: "idle",
        progress: 0,
        costUsd: 0,
      });
    }
    await ctx.db.patch("projects", projectId, {
      title: board.name,
      summary: board.summary,
      status: "ready",
    });
    await ctx.db.insert("jobEvents", {
      projectId,
      source: "convex",
      kind: "storyboard.completed",
      message: project.scrapeError
        ? "Built a 3-scene storyboard from the URL alone, because the scrape did not run."
        : "Built a 3-scene storyboard from the Firecrawl scrape with deterministic rules, no language model.",
      createdAt: Date.now(),
    });
    return board;
  },
});
