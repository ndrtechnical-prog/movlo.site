import { PublicArticleDoc } from "./firestorePublic.js";

const SITE_ORIGIN = "https://movlo.site";

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function absoluteAssetUrl(url?: string): string {
  if (!url) return `${SITE_ORIGIN}/assets/editorial/3d/gold-bullion-3d.jpg`;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${SITE_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
}

export function buildSitemapXml(articles: PublicArticleDoc[]): string {
  const staticPaths = [
    { loc: "/", changefreq: "hourly", priority: "1.0" },
    { loc: "/top-stories", changefreq: "hourly", priority: "1.0" },
    { loc: "/category/trending-news", changefreq: "hourly", priority: "0.95" },
    { loc: "/category/gold-markets", changefreq: "hourly", priority: "0.95" },
    { loc: "/category/crypto-binance", changefreq: "hourly", priority: "0.95" },
    { loc: "/category/technology", changefreq: "daily", priority: "0.9" },
    { loc: "/category/artificial-intelligence", changefreq: "daily", priority: "0.9" },
    { loc: "/category/entertainment", changefreq: "daily", priority: "0.8" },
    { loc: "/category/movies-tv", changefreq: "daily", priority: "0.8" },
    { loc: "/category/gaming", changefreq: "daily", priority: "0.8" },
    { loc: "/category/mobile-apps", changefreq: "daily", priority: "0.8" },
    { loc: "/category/social-media", changefreq: "daily", priority: "0.8" },
    { loc: "/category/internet-websites", changefreq: "weekly", priority: "0.7" },
    { loc: "/category/how-to-guides", changefreq: "weekly", priority: "0.8" },
    { loc: "/category/digital-lifestyle", changefreq: "weekly", priority: "0.7" },
    { loc: "/about", changefreq: "monthly", priority: "0.5" },
    { loc: "/contact", changefreq: "monthly", priority: "0.5" },
    { loc: "/editorial-policy", changefreq: "monthly", priority: "0.5" },
    { loc: "/privacy-policy", changefreq: "monthly", priority: "0.4" },
    { loc: "/terms", changefreq: "monthly", priority: "0.4" },
    { loc: "/disclaimer", changefreq: "monthly", priority: "0.4" },
    { loc: "/cookie-policy", changefreq: "monthly", priority: "0.4" }
  ];

  const staticEntries = staticPaths
    .map(
      (p) => `  <url>
    <loc>${escapeXml(`${SITE_ORIGIN}${p.loc}`)}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    )
    .join("\n");

  const articleEntries = articles
    .map((a) => {
      const lastmod = a.updatedAt || a.publishedAt || new Date().toISOString();
      const imgUrl = absoluteAssetUrl(a.featuredImageUrl);
      return `  <url>
    <loc>${escapeXml(`${SITE_ORIGIN}/article/${a.slug}`)}</loc>
    <lastmod>${escapeXml(new Date(lastmod).toISOString())}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
    <image:image>
      <image:loc>${escapeXml(imgUrl)}</image:loc>
      <image:title>${escapeXml(a.title)}</image:title>
      <image:caption>${escapeXml(a.featuredImageAlt || a.summary)}</image:caption>
    </image:image>
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${staticEntries}
${articleEntries}
</urlset>`;
}

export function buildNewsSitemapXml(articles: PublicArticleDoc[]): string {
  const recent = articles.slice(0, 50);
  const entries = recent
    .map((a) => {
      const pubDate = a.publishedAt || a.updatedAt || new Date().toISOString();
      const keywords = [a.primaryKeyword, ...(a.secondaryKeywords || [])]
        .filter((k): k is string => Boolean(k && k.trim()))
        .slice(0, 6)
        .join(", ");
      return `  <url>
    <loc>${escapeXml(`${SITE_ORIGIN}/article/${a.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>MOVLO</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${escapeXml(new Date(pubDate).toISOString())}</news:publication_date>
      <news:title>${escapeXml(a.title)}</news:title>${
        keywords ? `\n      <news:keywords>${escapeXml(keywords)}</news:keywords>` : ""
      }
    </news:news>
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${entries}
</urlset>`;
}

export function buildRssFeedXml(articles: PublicArticleDoc[]): string {
  const items = articles
    .slice(0, 50)
    .map((a) => {
      const link = `${SITE_ORIGIN}/article/${a.slug}`;
      const pubDate = new Date(a.publishedAt || a.updatedAt || Date.now()).toUTCString();
      const imgUrl = absoluteAssetUrl(a.featuredImageUrl);
      return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(a.seoDescription || a.summary)}</description>
      <category>${escapeXml(a.categoryName)}</category>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <enclosure url="${escapeXml(imgUrl)}" type="image/jpeg" />
      <media:content url="${escapeXml(imgUrl)}" medium="image" />
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
     xmlns:atom="http://www.w3.org/2005/Atom"
     xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>MOVLO — Gold Price News, Binance Crypto Strategy &amp; Global Trends</title>
    <link>${SITE_ORIGIN}/</link>
    <description>Daily spot gold (XAU/USD) analysis, Binance crypto next-move guides, and global trending stories from MOVLO.site.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
    <atom:link href="${SITE_ORIGIN}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;
}

export function buildSitemapIndexXml(): string {
  const now = new Date().toISOString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${SITE_ORIGIN}/sitemap.xml</loc>
    <lastmod>${escapeXml(now)}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${SITE_ORIGIN}/news-sitemap.xml</loc>
    <lastmod>${escapeXml(now)}</lastmod>
  </sitemap>
</sitemapindex>`;
}

export function injectMetaIntoHtml(
  baseHtml: string,
  meta: {
    title: string;
    description: string;
    canonical: string;
    robots?: string;
    ogType?: string;
    imageUrl?: string;
    imageAlt?: string;
    keywords?: string[];
    jsonLdGraph?: object[];
  }
): string {
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeCanonical = escapeHtml(meta.canonical);
  const safeRobots = escapeHtml(
    meta.robots || "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
  );
  const safeImage = escapeHtml(absoluteAssetUrl(meta.imageUrl));
  const safeImageAlt = escapeHtml(meta.imageAlt || meta.title);
  const safeOgType = escapeHtml(meta.ogType || "website");

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta name="robots" content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${safeRobots}" />`
    )
    .replace(
      /<meta property="og:title" content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta property="og:description" content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta property="og:type" content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${safeOgType}" />`
    )
    .replace(
      /<meta property="og:url" content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${safeCanonical}" />`
    )
    .replace(
      /<meta property="og:image" content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${safeImage}" />`
    )
    .replace(
      /<meta property="og:image:alt" content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:alt" content="${safeImageAlt}" />`
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta name="twitter:description" content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta name="twitter:image" content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${safeImage}" />`
    )
    .replace(
      /<meta name="twitter:image:alt" content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image:alt" content="${safeImageAlt}" />`
    )
    .replace(
      /<link rel="canonical" href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${safeCanonical}" />`
    );

  if (meta.keywords && meta.keywords.length > 0) {
    const safeKw = escapeHtml(meta.keywords.join(", "));
    html = html.replace(
      /<meta name="keywords" content="[^"]*"\s*\/?>/i,
      `<meta name="keywords" content="${safeKw}" />`
    );
  }

  if (meta.jsonLdGraph && meta.jsonLdGraph.length > 0) {
    const ldJson = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": meta.jsonLdGraph
    });
    html = html.replace(
      /<script type="application\/ld\+json" id="movlo-jsonld">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json" id="movlo-jsonld">${ldJson}</script>`
    );
  }

  return html;
}

export function renderArticleMetaHtml(baseHtml: string, article: PublicArticleDoc): string {
  const canonical = article.canonicalUrl || `${SITE_ORIGIN}/article/${article.slug}`;
  const rawTitle = article.seoTitle || article.title;
  const title = /\bMOVLO\b/i.test(rawTitle) ? rawTitle : `${rawTitle} | MOVLO`;
  const description = article.seoDescription || article.summary;
  const imageUrl = absoluteAssetUrl(article.featuredImageUrl);
  const keywords = [
    article.primaryKeyword,
    ...(article.secondaryKeywords || [])
  ].filter((k): k is string => Boolean(k && k.trim()));
  const wordCount = article.contentMarkdown
    ? article.contentMarkdown.trim().split(/\s+/).filter(Boolean).length
    : undefined;

  const graph: object[] = [
    {
      "@type": article.schemaType === "NewsArticle" ? "NewsArticle" : "Article",
      "@id": `${canonical}#article`,
      headline: article.title,
      description,
      image: [
        {
          "@type": "ImageObject",
          url: imageUrl,
          width: 1280,
          height: 720
        }
      ],
      datePublished: article.publishedAt || article.updatedAt,
      dateModified: article.updatedAt || article.publishedAt,
      articleSection: article.categoryName,
      keywords: keywords.join(", "),
      wordCount,
      inLanguage: "en",
      isAccessibleForFree: true,
      author: {
        "@type": "Person",
        name: article.authorName || "MOVLO Editorial Desk"
      },
      publisher: {
        "@type": "NewsMediaOrganization",
        name: "MOVLO",
        url: SITE_ORIGIN,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_ORIGIN}/icon-512.png`,
          width: 512,
          height: 512
        }
      },
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", ".editorial-prose p"]
      },
      mainEntityOfPage: canonical
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: article.categoryName,
          item: `${SITE_ORIGIN}/category/${article.categorySlug}`
        },
        { "@type": "ListItem", position: 3, name: article.title, item: canonical }
      ]
    }
  ];

  if (Array.isArray(article.faqs) && article.faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: article.faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.answer
        }
      }))
    });
  }

  return injectMetaIntoHtml(baseHtml, {
    title,
    description,
    canonical,
    ogType: "article",
    imageUrl,
    imageAlt: article.featuredImageAlt || article.title,
    keywords,
    jsonLdGraph: graph
  });
}

export function renderCollectionMetaHtml(
  baseHtml: string,
  opts: {
    title: string;
    description: string;
    canonical: string;
    articles: PublicArticleDoc[];
    categoryLabel?: string;
    categorySlug?: string;
  }
): string {
  const leadImage = opts.articles[0]?.featuredImageUrl;
  const graph: object[] = [
    {
      "@type": "CollectionPage",
      "@id": `${opts.canonical}#webpage`,
      url: opts.canonical,
      name: opts.title,
      description: opts.description,
      inLanguage: "en"
    },
    {
      "@type": "ItemList",
      itemListElement: opts.articles.slice(0, 15).map((art, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${SITE_ORIGIN}/article/${art.slug}`,
        name: art.title
      }))
    }
  ];

  if (opts.categoryLabel && opts.categorySlug) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: opts.categoryLabel,
          item: `${SITE_ORIGIN}/category/${opts.categorySlug}`
        }
      ]
    });
  }

  return injectMetaIntoHtml(baseHtml, {
    title: opts.title,
    description: opts.description,
    canonical: opts.canonical,
    imageUrl: leadImage,
    imageAlt: opts.title,
    jsonLdGraph: graph
  });
}
