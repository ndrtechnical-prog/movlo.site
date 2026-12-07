import fs from "fs";
import path from "path";

export interface PublicArticleDoc {
  id: string;
  title: string;
  slug: string;
  summary: string;
  contentMarkdown: string;
  categorySlug: string;
  categoryName: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  faqs?: Array<{ question: string; answer: string }>;
  internalLinks?: Array<{ title: string; slug: string }>;
  externalSources?: Array<{ title: string; url: string }>;
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  authorName: string;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  schemaType: "Article" | "NewsArticle";
  status: string;
  readingTimeMinutes: number;
  publishedAt?: string;
  updatedAt?: string;
}

export interface PublicSiteSettingsDoc {
  siteName?: string;
  tagline?: string;
  domain?: string;
  defaultSeoTitle?: string;
  defaultSeoDescription?: string;
}

function getFirebaseConfig(): { projectId: string; firestoreDatabaseId: string } {
  const cfgPath = path.join(process.cwd(), "firebase-applet-config.json");
  const raw = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
  return {
    projectId: String(raw.projectId || ""),
    firestoreDatabaseId: String(raw.firestoreDatabaseId || "(default)")
  };
}

function parseFirestoreValue(val: any): any {
  if (!val || typeof val !== "object") return undefined;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("timestampValue" in val) return val.timestampValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    const values = val.arrayValue?.values || [];
    return values.map(parseFirestoreValue);
  }
  if ("mapValue" in val) {
    const fields = val.mapValue?.fields || {};
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = parseFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function parseDocumentFields(doc: any): Record<string, any> {
  const fields = doc?.fields || {};
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = parseFirestoreValue(v);
  }
  const nameParts = String(doc?.name || "").split("/");
  out.id = out.id || nameParts[nameParts.length - 1] || "";
  return out;
}

import { STARTER_ARTICLES } from "../../src/lib/defaultCatalog.js";

let cachedArticles: { data: PublicArticleDoc[]; expiresAt: number } | null = null;
let cachedSettings: { data: PublicSiteSettingsDoc; expiresAt: number } | null = null;

function starterFallbackDocs(): PublicArticleDoc[] {
  return STARTER_ARTICLES.filter((a) => a.status === "published").map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    summary: a.summary,
    contentMarkdown: a.contentMarkdown,
    categorySlug: a.categorySlug,
    categoryName: a.categoryName,
    primaryKeyword: a.primaryKeyword,
    secondaryKeywords: a.secondaryKeywords,
    faqs: a.faqs,
    internalLinks: a.internalLinks,
    externalSources: a.externalSources,
    featuredImageUrl: a.featuredImageUrl,
    featuredImageAlt: a.featuredImageAlt,
    authorName: a.authorName,
    seoTitle: a.seoTitle,
    seoDescription: a.seoDescription,
    canonicalUrl: a.canonicalUrl,
    schemaType: a.schemaType,
    status: a.status,
    readingTimeMinutes: a.readingTimeMinutes,
    publishedAt: a.publishedAt
  }));
}

function mergeWithStarter(dbArticles: PublicArticleDoc[]): PublicArticleDoc[] {
  const bySlug = new Map<string, PublicArticleDoc>();
  for (const starter of starterFallbackDocs()) {
    bySlug.set(starter.slug.toLowerCase(), starter);
  }
  for (const dbArt of dbArticles) {
    if (dbArt.slug && dbArt.status === "published") {
      bySlug.set(dbArt.slug.toLowerCase(), dbArt);
    }
  }
  return Array.from(bySlug.values()).sort((a, b) => {
    const ta = new Date(a.publishedAt || a.updatedAt || 0).getTime();
    const tb = new Date(b.publishedAt || b.updatedAt || 0).getTime();
    return tb - ta;
  });
}

export async function fetchPublishedArticlesPublic(): Promise<PublicArticleDoc[]> {
  const now = Date.now();
  if (cachedArticles && now < cachedArticles.expiresAt) {
    return cachedArticles.data;
  }

  try {
    const cfg = getFirebaseConfig();
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      cfg.projectId
    )}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents:runQuery`;

    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "articles" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "status" },
              op: "EQUAL",
              value: { stringValue: "published" }
            }
          },
          limit: 200
        }
      })
    });

    if (!resp.ok) {
      const merged = mergeWithStarter([]);
      cachedArticles = { data: merged, expiresAt: now + 30_000 };
      return merged;
    }

    const rows = (await resp.json()) as Array<{ document?: any }>;
    const dbArticles = rows
      .filter((r) => Boolean(r.document))
      .map((r) => parseDocumentFields(r.document) as PublicArticleDoc)
      .filter((a) => a.slug && a.title && a.status === "published");

    const merged = mergeWithStarter(dbArticles);
    cachedArticles = { data: merged, expiresAt: now + 30_000 };
    return merged;
  } catch {
    return cachedArticles?.data || mergeWithStarter([]);
  }
}

export async function fetchPublishedArticleBySlugPublic(
  slug: string
): Promise<PublicArticleDoc | null> {
  const all = await fetchPublishedArticlesPublic();
  return all.find((a) => a.slug === slug) || null;
}

export async function fetchSiteSettingsPublic(): Promise<PublicSiteSettingsDoc> {
  const now = Date.now();
  if (cachedSettings && now < cachedSettings.expiresAt) {
    return cachedSettings.data;
  }

  try {
    const cfg = getFirebaseConfig();
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      cfg.projectId
    )}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/settings/site`;
    const resp = await fetch(url);
    if (!resp.ok) {
      return {
        siteName: "MOVLO",
        tagline: "What's Trending. What's Worth Knowing.",
        domain: "https://movlo.site"
      };
    }
    const doc = await resp.json();
    const parsed = parseDocumentFields(doc) as PublicSiteSettingsDoc;
    cachedSettings = { data: parsed, expiresAt: now + 60_000 };
    return parsed;
  } catch {
    return {
      siteName: "MOVLO",
      tagline: "What's Trending. What's Worth Knowing.",
      domain: "https://movlo.site"
    };
  }
}
