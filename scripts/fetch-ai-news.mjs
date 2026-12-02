#!/usr/bin/env node
/**
 * CreatorAIRadar.com - Automated AI News & Social Drafts Bot (Zero-Dependency Node.js)
 *
 * What it does:
 * 1. Fetches live RSS feeds from top AI & Tech sources.
 * 2. Filters for AI creator, video, voice, YouTube, and editing news.
 * 3. If GEMINI_API_KEY is set, uses Gemini to rewrite each item into a crisp
 *    3-bullet "Why it matters for creators" summary + generates ready-to-post X (Twitter) drafts.
 * 4. Saves output to data/news.json, data/news-fallback.js, and data/social-drafts.md.
 *
 * Usage:
 *   node scripts/fetch-ai-news.mjs
 *   (Optional with AI rewriting):
 *   $env:GEMINI_API_KEY="your_key_here"; node scripts/fetch-ai-news.mjs
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const RSS_FEEDS = [
  { name: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
  { name: "Product Hunt", url: "https://www.producthunt.com/feed" }
];

const CREATOR_KEYWORDS = [
  "ai", "video", "voice", "audio", "creator", "youtube", "avatar",
  "edit", "caption", "dubbing", "podcast", "shorts", "reels", "runway",
  "elevenlabs", "heygen", "openai", "gemini", "sora", "kling", "clip"
];

function stripHtml(text = "") {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = block.match(regex);
  return match ? stripHtml(match[1]) : "";
}

function extractAtomLink(block) {
  const match = block.match(/<link[^>]+href=["']([^"']+)["']/i);
  return match ? match[1] : "";
}

function parseRssItems(xml, sourceName) {
  const items = [];
  const rawBlocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];

  for (const block of rawBlocks.slice(0, 15)) {
    const title = extractTag(block, "title");
    const link = extractTag(block, "link") || extractAtomLink(block);
    const description =
      extractTag(block, "description") ||
      extractTag(block, "summary") ||
      extractTag(block, "content");
    const pubDate =
      extractTag(block, "pubDate") ||
      extractTag(block, "published") ||
      extractTag(block, "updated");

    if (!title || !link) continue;

    const hay = `${title} ${description}`.toLowerCase();
    const score = CREATOR_KEYWORDS.reduce((acc, kw) => acc + (hay.includes(kw) ? 1 : 0), 0);
    if (score === 0) continue;

    let dateStr = new Date().toISOString().slice(0, 10);
    if (pubDate) {
      const parsed = new Date(pubDate);
      if (!Number.isNaN(parsed.getTime())) {
        dateStr = parsed.toISOString().slice(0, 10);
      }
    }

    items.push({
      title,
      source: sourceName,
      sourceUrl: link,
      rawSummary: description.slice(0, 420),
      date: dateStr,
      score
    });
  }
  return items;
}

function inferCategory(text) {
  const t = text.toLowerCase();
  if (t.includes("voice") || t.includes("audio") || t.includes("dub") || t.includes("podcast")) return "Voice & Dubbing";
  if (t.includes("avatar") || t.includes("heygen") || t.includes("synthesia")) return "AI Avatars";
  if (t.includes("short") || t.includes("reel") || t.includes("clip") || t.includes("tiktok")) return "Shorts & Clips";
  if (t.includes("youtube") || t.includes("thumbnail") || t.includes("creator")) return "YouTube Growth";
  return "Video Generation";
}

async function rewriteWithGemini(items, apiKey) {
  const prompt = `You are the senior editor of CreatorAIRadar.com (an English AI Creator Tools & News hub).
Rewrite these ${items.length} tech/AI news items for YouTubers, video editors, and digital creators.
Return ONLY valid JSON array (no markdown fences) where each element has:
- "id": string
- "title": punchy, original English headline (max 90 chars)
- "category": one of ["Video Generation", "Voice & Dubbing", "Shorts & Clips", "Captions & Editing", "YouTube Growth", "AI Avatars"]
- "date": YYYY-MM-DD
- "source": source name
- "sourceUrl": original url
- "summary": concise 1-2 sentence original summary
- "whyItMatters": array of exactly 3 short actionable bullet points for creators
- "xPost": a punchy 220-char X/Twitter post promoting this news with a CTA to CreatorAIRadar.com

Input items:
${JSON.stringify(items, null, 2)}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.5 }
      })
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty Gemini response");
  return JSON.parse(text);
}

async function main() {
  console.log("CreatorAIRadar Bot: Fetching RSS feeds...");
  const collected = [];

  for (const feed of RSS_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: { "User-Agent": "CreatorAIRadarBot/1.0 (+https://creatorairadar.com)" }
      });
      if (!res.ok) {
        console.warn(`Skipped ${feed.name} (HTTP ${res.status})`);
        continue;
      }
      const xml = await res.text();
      const parsed = parseRssItems(xml, feed.name);
      collected.push(...parsed);
      console.log(`  + ${feed.name}: ${parsed.length} relevant items`);
    } catch (err) {
      console.warn(`  ! Failed ${feed.name}: ${err.message}`);
    }
  }

  if (collected.length === 0) {
    console.error("No items fetched. Check internet connection and try again.");
    process.exit(1);
  }

  const topItems = collected
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const apiKey = process.env.GEMINI_API_KEY;
  let finalNews;

  if (apiKey) {
    console.log("GEMINI_API_KEY detected! Rewriting news & generating X drafts...");
    finalNews = await rewriteWithGemini(topItems, apiKey);
  } else {
    console.log("No GEMINI_API_KEY set. Saving clean RSS summaries directly...");
    finalNews = topItems.map((item, idx) => ({
      id: `live-${Date.now()}-${idx + 1}`,
      title: item.title,
      category: inferCategory(`${item.title} ${item.rawSummary}`),
      date: item.date,
      source: item.source,
      sourceUrl: item.sourceUrl,
      summary: item.rawSummary || "Read the full announcement at the original source.",
      whyItMatters: [
        "Fresh release spotted by CreatorAIRadar automated monitor.",
        "Evaluate how this update impacts your video or audio workflow.",
        "Compare pricing and alternatives in our curated tool directory."
      ],
      xPost: `NEW AI Creator Update: ${item.title}\n\nFull breakdown + top creator tools -> https://creatorairadar.com #AITools #Creators`
    }));
  }

  const newsJsonPath = path.join(ROOT, "data", "news.json");
  const fallbackJsPath = path.join(ROOT, "data", "news-fallback.js");
  const socialPath = path.join(ROOT, "data", "social-drafts.md");

  const cleanPublicNews = finalNews.map(({ xPost, ...rest }) => rest);
  await fs.writeFile(newsJsonPath, JSON.stringify(cleanPublicNews, null, 2), "utf8");
  await fs.writeFile(
    fallbackJsPath,
    `// Auto-generated by scripts/fetch-ai-news.mjs\nexport const FALLBACK_NEWS = ${JSON.stringify(cleanPublicNews, null, 2)};\n`,
    "utf8"
  );

  const socialMd = [
    `# Ready-to-Post X (Twitter) & Reels Hooks (${new Date().toISOString().slice(0, 10)})`,
    "",
    ...finalNews.map((item, i) => `## ${i + 1}. ${item.title}\n\n${item.xPost || item.summary}\n\nSource: ${item.sourceUrl}\n`)
  ].join("\n");

  await fs.writeFile(socialPath, socialMd, "utf8");
  console.log(`Done! Updated ${cleanPublicNews.length} news items and generated data/social-drafts.md.`);
}

main().catch((err) => {
  console.error("Bot error:", err);
  process.exit(1);
});
