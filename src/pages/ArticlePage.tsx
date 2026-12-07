import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Share2, Check, ExternalLink } from "lucide-react";
import { AdSettings, Article } from "../types";
import { ArticleCard, formatEditorialDate } from "../components/ArticleCard";
import { AdSlot } from "../components/AdSlot";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { GyroTiltImage } from "../components/GyroTiltImage";
import { recordArticleView } from "../lib/firestoreRepo";

interface ArticlePageProps {
  article: Article | null;
  allArticles: Article[];
  adSettings: AdSettings;
  onNavigate: (path: string) => void;
}

export const ArticlePage: React.FC<ArticlePageProps> = ({
  article,
  allArticles,
  adSettings,
  onNavigate
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (article && article.status === "published") {
      recordArticleView(article.id);
    }
  }, [article?.id, article?.status]);

  const relatedArticles = useMemo(() => {
    if (!article) return [];
    const sameCat = allArticles.filter(
      (a) => a.id !== article.id && a.categorySlug === article.categorySlug
    );
    const others = allArticles.filter(
      (a) => a.id !== article.id && a.categorySlug !== article.categorySlug
    );
    return [...sameCat, ...others].slice(0, 3);
  }, [article, allArticles]);

  const sidebarPopular = useMemo(() => {
    if (!article) return [];
    return allArticles.filter((a) => a.id !== article.id).slice(0, 4);
  }, [article, allArticles]);

  if (!article) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-editorial text-3xl font-bold text-[#0A0A0A] mb-3">
          Story not found
        </h1>
        <p className="text-sm text-neutral-600 mb-6">
          This article may have been moved or is no longer available.
        </p>
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="px-5 py-2.5 bg-[#0A0A0A] text-white text-xs font-semibold cursor-pointer"
        >
          Back to Home
        </button>
      </main>
    );
  }

  const shareUrl = `https://movlo.site/article/${article.slug}`;
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Simple Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 mb-5"
      >
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("/");
          }}
          className="hover:text-[#0A0A0A]"
        >
          Home
        </a>
        <span>/</span>
        <a
          href={`/category/${article.categorySlug}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/category/${article.categorySlug}`);
          }}
          className="hover:text-[#0A0A0A] font-medium text-neutral-800"
        >
          {article.categoryName}
        </a>
      </nav>

      {/* Main Reading Column + Quiet Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <article className="lg:col-span-8">
          {/* Clear Unboxed Category Label */}
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-3">
            {article.categoryName}
          </p>

          {/* Single H1 Headline */}
          <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[40px] font-bold text-[#0A0A0A] leading-[1.16] mb-4">
            {article.title}
          </h1>

          {/* Clear Summary */}
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed mb-6 max-w-[68ch]">
            {article.summary}
          </p>

          {/* Clean Byline & Share Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 border-y border-neutral-200 mb-7 text-xs text-neutral-600">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-semibold text-[#0A0A0A]">{article.authorName}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={article.publishedAt}>
                Updated {formatEditorialDate(article.publishedAt)}
              </time>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{article.readingTimeMinutes} min read</span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${article.title} — ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0A0A0A] font-medium"
              >
                WhatsApp
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(article.title)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0A0A0A] font-medium"
              >
                Telegram
              </a>
              <a
                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(article.title)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0A0A0A] font-medium"
              >
                X
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 text-neutral-700 hover:text-[#0A0A0A] cursor-pointer font-medium"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy Link"}</span>
              </button>
            </div>
          </div>

          {/* Gyro-Sensitive Interactive 3D Hero Image */}
          {article.featuredImageUrl && (
            <figure className="mb-8">
              <GyroTiltImage
                src={article.featuredImageUrl}
                alt={article.featuredImageAlt || article.title}
                fallbackTitle={article.title}
                intensity={12}
                loading="eager"
                className="aspect-[16/9]"
              />
              {article.featuredImageAlt && (
                <figcaption className="mt-2.5 text-xs text-neutral-500">
                  {article.featuredImageAlt}
                </figcaption>
              )}
            </figure>
          )}

          {/* Below Introduction Ad Slot */}
          <AdSlot placement="below_intro" adSettings={adSettings} />

          {/* Clean Readable Prose */}
          <MarkdownRenderer
            markdown={article.contentMarkdown}
            adSettings={adSettings}
            onNavigate={onNavigate}
          />

          {/* Quiet Internal Links */}
          {article.internalLinks && article.internalLinks.length > 0 && (
            <section className="mt-10 pt-6 border-t border-neutral-200 max-w-[68ch]">
              <h2 className="font-editorial text-lg font-bold text-[#0A0A0A] mb-3">
                Read Next
              </h2>
              <ul className="space-y-2 text-sm">
                {article.internalLinks.map((linkItem, i) => (
                  <li key={i}>
                    <a
                      href={`/article/${linkItem.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/article/${linkItem.slug}`);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="text-[#0A0A0A] font-medium hover:underline underline-offset-4 decoration-neutral-400"
                    >
                      {linkItem.title}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Frequently Asked Questions */}
          {article.faqs && article.faqs.length > 0 && (
            <section
              aria-label="Frequently Asked Questions"
              className="mt-10 pt-8 border-t border-[#0A0A0A] max-w-[68ch]"
            >
              <h2 className="font-editorial text-2xl font-bold text-[#0A0A0A] mb-5">
                Quick Questions &amp; Answers
              </h2>
              <div className="divide-y divide-neutral-200 border-y border-neutral-200">
                {article.faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={idx} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <h3 className="font-sans text-base font-semibold text-[#0A0A0A]">
                          {faq.question}
                        </h3>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-neutral-500 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <p className="mt-2.5 text-sm text-neutral-600 leading-relaxed pr-6">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Sources */}
          {article.externalSources && article.externalSources.length > 0 && (
            <section className="mt-8 pt-6 border-t border-neutral-200 max-w-[68ch]">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500 mb-3">
                References
              </h2>
              <ul className="space-y-1.5 text-sm">
                {article.externalSources.map((src, i) => (
                  <li key={i}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-neutral-700 hover:text-[#0A0A0A] underline underline-offset-4 decoration-neutral-300"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* After Article Ad Slot */}
          <AdSlot placement="after_article" adSettings={adSettings} className="mt-10" />
        </article>

        {/* Clean Sticky Right Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-8 border-t lg:border-t-0 lg:border-l border-neutral-200 pt-8 lg:pt-0 lg:pl-8">
          <AdSlot placement="sidebar" adSettings={adSettings} className="mt-0" />

          <div>
            <h2 className="font-editorial text-xl font-bold text-[#0A0A0A] pb-3 border-b border-[#0A0A0A] mb-2">
              Top Stories
            </h2>
            <div>
              {sidebarPopular.map((item) => (
                <ArticleCard
                  key={item.id}
                  article={item}
                  onNavigate={onNavigate}
                  variant="compact"
                  showThumb
                />
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* More Stories */}
      {relatedArticles.length > 0 && (
        <section aria-label="More Stories" className="mt-16 pt-10 border-t border-[#0A0A0A]">
          <h2 className="font-editorial text-2xl font-bold text-[#0A0A0A] mb-6">
            More Stories
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {relatedArticles.map((art) => (
              <ArticleCard key={art.id} article={art} onNavigate={onNavigate} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
