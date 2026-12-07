import React, { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AdSettings, Article, Category, SiteSettings } from "../types";
import { ArticleCard, formatEditorialDate } from "../components/ArticleCard";
import { AdSlot } from "../components/AdSlot";

interface HomePageProps {
  articles: Article[];
  categories: Category[];
  metricsMap: Record<string, number>;
  siteSettings: SiteSettings;
  adSettings: AdSettings;
  onNavigate: (path: string) => void;
}

const FILTER_TABS = [
  { key: "all", label: "All Stories" },
  { key: "gold-markets", label: "Gold & Markets" },
  { key: "crypto-binance", label: "Crypto & Binance" },
  { key: "trending-news", label: "Trending News" },
  { key: "artificial-intelligence", label: "Tech & AI" },
  { key: "how-to-guides", label: "Guides" }
];

export const HomePage: React.FC<HomePageProps> = ({
  articles,
  metricsMap,
  adSettings,
  onNavigate
}) => {
  const [activeFilter, setActiveFilter] = useState("all");
  const [latestLimit, setLatestLimit] = useState(9);

  const topStories = useMemo(() => {
    const flagged = articles.filter((a) => a.isBreaking || a.isFeatured);
    return (flagged.length >= 4 ? flagged : articles).slice(0, 4);
  }, [articles]);

  const leadHero = topStories[0] || articles[0];
  const sideDispatches = topStories.slice(1, 4);

  const filteredStories = useMemo(() => {
    if (activeFilter === "all") return articles;
    if (activeFilter === "artificial-intelligence") {
      return articles.filter((a) =>
        ["artificial-intelligence", "technology", "internet-websites"].includes(a.categorySlug)
      );
    }
    if (activeFilter === "trending-news") {
      return articles.filter((a) => a.categorySlug === "trending-news" || a.isBreaking);
    }
    return articles.filter((a) => a.categorySlug === activeFilter);
  }, [articles, activeFilter]);

  const popularThisWeek = useMemo(() => {
    return [...articles]
      .sort((a, b) => {
        const va = metricsMap[a.id] || 0;
        const vb = metricsMap[b.id] || 0;
        if (vb !== va) return vb - va;
        if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1;
        return 0;
      })
      .slice(0, 5);
  }, [articles, metricsMap]);

  if (articles.length === 0) {
    return (
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-3">
          Stories are being updated
        </h1>
        <p className="text-sm text-neutral-600 max-w-md mx-auto">
          Please check back in a moment for the latest gold, crypto, and market news.
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14">
      {/* Header Banner Ad Placement */}
      <AdSlot placement="header_banner" adSettings={adSettings} className="mt-0 mb-8" />

      {/* 1. TOP STORIES */}
      <section aria-label="Top Stories" className="mb-14">
        <div className="flex items-end justify-between border-b border-[#0A0A0A] pb-3 mb-6">
          <div>
            <p className="text-xs font-medium text-neutral-500 mb-1">
              Latest updates across Gold, Binance &amp; Global Markets
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0A0A0A]">
              Top Stories
            </h1>
          </div>
          <a
            href="/top-stories"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/top-stories");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A0A0A] hover:underline underline-offset-4 shrink-0 whitespace-nowrap"
          >
            <span>More news</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {leadHero && (
            <div className="lg:col-span-7">
              <ArticleCard
                article={leadHero}
                onNavigate={onNavigate}
                variant="featured"
              />
            </div>
          )}

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-neutral-200 pt-6 lg:pt-0 lg:pl-7">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500 mb-2 font-sans">
              More Top Stories
            </h2>
            <div>
              {sideDispatches.map((art) => (
                <ArticleCard
                  key={art.id}
                  article={art}
                  onNavigate={onNavigate}
                  variant="compact"
                  showThumb
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Homepage Editorial Strip Ad */}
      <AdSlot placement="homepage_banner" adSettings={adSettings} className="mb-14" />

      {/* 2. LATEST STORIES WITH CLEAR CATEGORY FILTER */}
      <section aria-label="Explore Stories" className="mb-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#0A0A0A] pb-4 mb-8">
          <div>
            <h2 className="font-editorial text-2xl sm:text-[26px] font-bold text-[#0A0A0A]">
              Market Reports &amp; Guides
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Clear, plain-English news on gold prices and Binance crypto moves
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter stories by topic"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
          >
            {FILTER_TABS.map((tab) => {
              const active = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveFilter(tab.key);
                    setLatestLimit(9);
                  }}
                  className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0A0A0A] text-white"
                      : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 hover:text-[#0A0A0A]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {filteredStories.slice(0, latestLimit).map((art) => (
                <ArticleCard key={art.id} article={art} onNavigate={onNavigate} />
              ))}
            </div>

            {filteredStories.length > latestLimit && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setLatestLimit((prev) => prev + 9)}
                  className="px-6 py-2.5 border border-[#0A0A0A] text-xs font-semibold text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition-colors cursor-pointer"
                >
                  Load More ({filteredStories.length - latestLimit} left)
                </button>
                <button
                  type="button"
                  onClick={() => setLatestLimit(filteredStories.length)}
                  className="px-5 py-2.5 border border-neutral-300 text-xs font-semibold text-neutral-700 hover:border-[#0A0A0A] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                >
                  Show All ({filteredStories.length})
                </button>
              </div>
            )}
          </div>

          {/* 3. MOST READ */}
          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-neutral-200 pt-8 lg:pt-0 lg:pl-8 lg:sticky lg:top-20">
            <div className="border-b border-[#0A0A0A] pb-3 mb-4">
              <h2 className="font-editorial text-xl font-bold text-[#0A0A0A]">
                Most Read This Week
              </h2>
            </div>

            <ol className="divide-y divide-neutral-200">
              {popularThisWeek.map((art, index) => (
                <li key={art.id} className="py-4 first:pt-0">
                  <a
                    href={`/article/${art.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/article/${art.slug}`);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="group flex items-start gap-4"
                  >
                    <span className="font-mono-tabular text-lg font-semibold text-neutral-300 group-hover:text-[#0A0A0A] transition-colors shrink-0">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="text-xs text-neutral-500 mb-1">
                        {art.categoryName} · {formatEditorialDate(art.publishedAt)}
                      </p>
                      <h3 className="font-editorial text-base font-bold text-[#0A0A0A] leading-snug group-hover:underline underline-offset-4 decoration-neutral-400">
                        {art.title}
                      </h3>
                    </div>
                  </a>
                </li>
              ))}
            </ol>

            <AdSlot placement="sidebar" adSettings={adSettings} className="mt-8" />
          </aside>
        </div>
      </section>
    </main>
  );
};
