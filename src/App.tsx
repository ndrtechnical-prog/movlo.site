import React, { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  AdSettings,
  Article,
  Category,
  SiteSettings
} from "./types";
import { auth, testConnection } from "./lib/firebase";
import {
  fetchAdSettings,
  fetchArticleMetricsMap,
  fetchCategories,
  fetchPublishedArticles,
  fetchSiteSettings
} from "./lib/firestoreRepo";
import {
  DEFAULT_AD_SETTINGS,
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
  STARTER_ARTICLES
} from "./lib/defaultCatalog";
import { applySeoHead, toAbsoluteAssetUrl } from "./lib/seoHead";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/HomePage";
import { CategoryPage } from "./pages/CategoryPage";
import { SearchPage } from "./pages/SearchPage";
import { ArticlePage } from "./pages/ArticlePage";
import { TrustPages, TrustRoute } from "./pages/TrustPages";
import { AdminDashboard } from "./pages/AdminDashboard";

const TRUST_ROUTES: TrustRoute[] = [
  "/about",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/disclaimer",
  "/editorial-policy",
  "/cookie-policy"
];

export function App() {
  const [currentUrl, setCurrentUrl] = useState(
    () => `${window.location.pathname}${window.location.search}`
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [articles, setArticles] = useState<Article[]>(STARTER_ARTICLES);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [adSettings, setAdSettings] = useState<AdSettings>(DEFAULT_AD_SETTINGS);
  const [metricsMap, setMetricsMap] = useState<Record<string, number>>({});

  const refreshPublicData = useCallback(async () => {
    const [dbArticles, dbCats, dbSite, dbAds, dbMetrics] = await Promise.all([
      fetchPublishedArticles().catch(() => []),
      fetchCategories().catch(() => []),
      fetchSiteSettings().catch(() => DEFAULT_SITE_SETTINGS),
      fetchAdSettings().catch(() => DEFAULT_AD_SETTINGS),
      fetchArticleMetricsMap().catch(() => ({}))
    ]);

    const mergedArticlesMap = new Map<string, Article>();
    for (const art of STARTER_ARTICLES) {
      mergedArticlesMap.set(art.slug.toLowerCase(), art);
    }
    for (const art of dbArticles) {
      mergedArticlesMap.set(art.slug.toLowerCase(), art);
    }
    const mergedArticles = Array.from(mergedArticlesMap.values()).sort((a, b) => {
      const ta = new Date(a.publishedAt || 0).getTime();
      const tb = new Date(b.publishedAt || 0).getTime();
      return tb - ta;
    });

    const mergedCatsMap = new Map<string, Category>();
    for (const cat of DEFAULT_CATEGORIES) {
      mergedCatsMap.set(cat.slug.toLowerCase(), cat);
    }
    for (const cat of dbCats) {
      mergedCatsMap.set(cat.slug.toLowerCase(), cat);
    }
    const mergedCats = Array.from(mergedCatsMap.values()).sort(
      (a, b) => (a.order || 0) - (b.order || 0)
    );

    setArticles(mergedArticles);
    setCategories(mergedCats);
    setSiteSettings(dbSite);
    setAdSettings(dbAds);
    setMetricsMap(dbMetrics);
  }, []);

  useEffect(() => {
    testConnection().catch(() => false);
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    refreshPublicData();
    return () => unsub();
  }, [refreshPublicData]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentUrl(`${window.location.pathname}${window.location.search}`);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith("/") ? path : `/${path}`;
    if (`${window.location.pathname}${window.location.search}` !== normalized) {
      window.history.pushState({}, "", normalized);
    }
    setCurrentUrl(normalized);
  }, []);

  const { pathname, searchParams } = useMemo(() => {
    const u = new URL(currentUrl, "https://movlo.site");
    return { pathname: u.pathname, searchParams: u.searchParams };
  }, [currentUrl]);

  const activeArticle = useMemo(() => {
    const match = pathname.match(/^\/article\/([a-z0-9-]+)$/i);
    if (!match) return null;
    const slug = match[1].toLowerCase();
    return articles.find((a) => a.slug === slug) || null;
  }, [pathname, articles]);

  const activeCategorySlug = useMemo(() => {
    if (pathname === "/top-stories" || pathname === "/trending") {
      return "top-stories";
    }
    const match = pathname.match(/^\/category\/([a-z0-9-]+)$/i);
    return match ? match[1].toLowerCase() : null;
  }, [pathname]);

  // Synchronize document title, meta tags, canonical link, and JSON-LD schema
  useEffect(() => {
    if (pathname.startsWith("/admin")) {
      applySeoHead({
        title: "Editorial Studio — MOVLO",
        description: "Private editorial workspace for MOVLO.site.",
        path: "/admin",
        noindex: true
      });
      return;
    }

    if (pathname.startsWith("/article/") && activeArticle) {
      const canonical = `https://movlo.site/article/${activeArticle.slug}`;
      const absImage = toAbsoluteAssetUrl(activeArticle.featuredImageUrl);
      const rawTitle = activeArticle.seoTitle || activeArticle.title;
      const finalTitle = /\bMOVLO\b/i.test(rawTitle) ? rawTitle : `${rawTitle} | MOVLO`;
      const keywords = [
        activeArticle.primaryKeyword,
        ...(activeArticle.secondaryKeywords || [])
      ].filter((k): k is string => Boolean(k && k.trim()));
      const wordCount = activeArticle.contentMarkdown
        ? activeArticle.contentMarkdown.trim().split(/\s+/).filter(Boolean).length
        : undefined;

      const graph: object[] = [
        {
          "@type": activeArticle.schemaType === "NewsArticle" ? "NewsArticle" : "Article",
          "@id": `${canonical}#article`,
          headline: activeArticle.title,
          description: activeArticle.seoDescription || activeArticle.summary,
          image: [
            {
              "@type": "ImageObject",
              url: absImage,
              width: 1280,
              height: 720
            }
          ],
          datePublished: activeArticle.publishedAt,
          dateModified: activeArticle.publishedAt,
          articleSection: activeArticle.categoryName,
          keywords: keywords.join(", "),
          wordCount,
          inLanguage: "en",
          isAccessibleForFree: true,
          author: { "@type": "Person", name: activeArticle.authorName },
          publisher: {
            "@type": "NewsMediaOrganization",
            name: siteSettings.siteName || "MOVLO",
            url: "https://movlo.site/",
            logo: {
              "@type": "ImageObject",
              url: "https://movlo.site/icon-512.png",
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
            { "@type": "ListItem", position: 1, name: "Home", item: "https://movlo.site/" },
            {
              "@type": "ListItem",
              position: 2,
              name: activeArticle.categoryName,
              item: `https://movlo.site/category/${activeArticle.categorySlug}`
            },
            { "@type": "ListItem", position: 3, name: activeArticle.title, item: canonical }
          ]
        }
      ];

      if (activeArticle.faqs && activeArticle.faqs.length > 0) {
        graph.push({
          "@type": "FAQPage",
          mainEntity: activeArticle.faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer }
          }))
        });
      }

      applySeoHead({
        title: finalTitle,
        description: activeArticle.seoDescription || activeArticle.summary,
        path: `/article/${activeArticle.slug}`,
        ogType: "article",
        imageUrl: activeArticle.featuredImageUrl,
        imageAlt: activeArticle.featuredImageAlt || activeArticle.title,
        keywords,
        publishedTime: activeArticle.publishedAt,
        section: activeArticle.categoryName,
        jsonLdGraph: graph
      });
      return;
    }

    if (activeCategorySlug) {
      const cat = categories.find((c) => c.slug === activeCategorySlug);
      const isTopStories = activeCategorySlug === "top-stories";
      const label = isTopStories
        ? "Top Stories"
        : cat?.name ||
          activeCategorySlug
            .split("-")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
      const catArticles = isTopStories
        ? articles
        : articles.filter((a) =>
            activeCategorySlug === "trending-news"
              ? a.categorySlug === activeCategorySlug || a.isBreaking
              : a.categorySlug === activeCategorySlug
          );
      const leadImg = catArticles[0]?.featuredImageUrl;
      const routePath = isTopStories ? "/top-stories" : `/category/${activeCategorySlug}`;

      applySeoHead({
        title: `${label} – Latest News, Analysis & Guides | MOVLO`,
        description: isTopStories
          ? "Live Top Stories on gold prices, Binance crypto strategies, and global market news."
          : cat?.description ||
            `Read the latest ${label} news, market analysis, and guides on MOVLO.`,
        path: routePath,
        imageUrl: leadImg,
        imageAlt: `${label} coverage on MOVLO`,
        jsonLdGraph: [
          {
            "@type": "CollectionPage",
            "@id": `https://movlo.site/category/${activeCategorySlug}#webpage`,
            url: `https://movlo.site/category/${activeCategorySlug}`,
            name: `${label} | MOVLO`,
            description: cat?.description || `${label} coverage on MOVLO`,
            inLanguage: "en"
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://movlo.site/" },
              {
                "@type": "ListItem",
                position: 2,
                name: label,
                item: `https://movlo.site/category/${activeCategorySlug}`
              }
            ]
          },
          {
            "@type": "ItemList",
            itemListElement: catArticles.slice(0, 12).map((art, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `https://movlo.site/article/${art.slug}`,
              name: art.title
            }))
          }
        ]
      });
      return;
    }

    if (pathname === "/search") {
      applySeoHead({
        title: "Search MOVLO — What's Trending. What's Worth Knowing.",
        description: "Search trending articles, guides, and analysis across MOVLO.site.",
        path: "/search",
        noindex: true
      });
      return;
    }

    if (TRUST_ROUTES.includes(pathname as TrustRoute)) {
      const label = pathname.replace("/", "").replace(/-/g, " ");
      applySeoHead({
        title: `${label.replace(/\b\w/g, (c) => c.toUpperCase())} | MOVLO`,
        description: siteSettings.defaultSeoDescription,
        path: pathname
      });
      return;
    }

    applySeoHead({
      title: "MOVLO – Gold Price News, Binance Crypto Strategy & Trends",
      description:
        "Track daily gold (XAU/USD) fluctuations, macro market research, Binance PAXG & Bitcoin strategies, and trending AI and tech analysis on MOVLO.",
      path: "/",
      imageUrl: "/assets/editorial/3d/gold-bullion-3d.jpg",
      imageAlt: "MOVLO 3D editorial render of gold bullion bars and global crypto market analysis",
      keywords: [
        "gold price news",
        "XAUUSD forecast",
        "Binance crypto strategy",
        "PAXG USDT",
        "Bitcoin market analysis",
        "MOVLO"
      ],
      jsonLdGraph: [
        {
          "@type": "WebSite",
          "@id": "https://movlo.site/#website",
          url: "https://movlo.site/",
          name: "MOVLO",
          description: siteSettings.tagline || "What's Trending. What's Worth Knowing.",
          inLanguage: "en",
          potentialAction: {
            "@type": "SearchAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: "https://movlo.site/search?q={search_term_string}"
            },
            "query-input": "required name=search_term_string"
          }
        },
        {
          "@type": "NewsMediaOrganization",
          "@id": "https://movlo.site/#organization",
          name: siteSettings.siteName || "MOVLO",
          url: "https://movlo.site/",
          logo: {
            "@type": "ImageObject",
            url: "https://movlo.site/icon-512.png",
            width: 512,
            height: 512
          }
        },
        {
          "@type": "ItemList",
          name: "Latest Gold, Binance Crypto & Trending Stories",
          itemListElement: articles.slice(0, 15).map((art, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `https://movlo.site/article/${art.slug}`,
            name: art.title
          }))
        }
      ]
    });
  }, [pathname, activeArticle, activeCategorySlug, articles, categories, siteSettings]);

  const renderRoute = () => {
    if (pathname.startsWith("/admin")) {
      return (
        <AdminDashboard
          user={user}
          authReady={authReady}
          categories={categories}
          metricsMap={metricsMap}
          siteSettings={siteSettings}
          adSettings={adSettings}
          onRefreshPublicData={refreshPublicData}
          onNavigate={navigate}
        />
      );
    }

    if (pathname.startsWith("/article/")) {
      return (
        <ArticlePage
          article={activeArticle}
          allArticles={articles}
          adSettings={adSettings}
          onNavigate={navigate}
        />
      );
    }

    if (activeCategorySlug) {
      return (
        <CategoryPage
          slug={activeCategorySlug}
          articles={articles}
          categories={categories}
          adSettings={adSettings}
          onNavigate={navigate}
        />
      );
    }

    if (pathname === "/search") {
      return (
        <SearchPage
          initialQuery={searchParams.get("q") || ""}
          articles={articles}
          onNavigate={navigate}
        />
      );
    }

    if (TRUST_ROUTES.includes(pathname as TrustRoute)) {
      return <TrustPages route={pathname as TrustRoute} onNavigate={navigate} />;
    }

    return (
      <HomePage
        articles={articles}
        categories={categories}
        metricsMap={metricsMap}
        siteSettings={siteSettings}
        adSettings={adSettings}
        onNavigate={navigate}
      />
    );
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white text-[#0A0A0A]">
        <Header
          currentPath={pathname}
          onNavigate={navigate}
          siteSettings={siteSettings}
        />
        <div className="flex-1">{renderRoute()}</div>
        <Footer
          categories={categories}
          siteSettings={siteSettings}
          onNavigate={navigate}
        />
      </div>
    </ErrorBoundary>
  );
}

export default App;
