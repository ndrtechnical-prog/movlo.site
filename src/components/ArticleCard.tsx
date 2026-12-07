import React from "react";
import { Article } from "../types";
import { GyroTiltImage } from "./GyroTiltImage";

interface ArticleCardProps {
  article: Article;
  onNavigate: (path: string) => void;
  variant?: "default" | "featured" | "compact";
  showThumb?: boolean;
}

export function formatEditorialDate(dateStr?: string): string {
  if (!dateStr) return "Recent";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Recent";

  const diffMs = Date.now() - d.getTime();
  if (diffMs >= 0) {
    const mins = Math.floor(diffMs / 60000);
    if (mins < 5) return "Just now";
    if (mins < 60) return `${mins} mins ago`;
    const hours = Math.floor(mins / 60);
    if (hours === 1) return "1 hour ago";
    if (hours < 24) return `${hours} hours ago`;
  }

  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  onNavigate,
  variant = "default",
  showThumb = false
}) => {
  const handleOpen = (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate(`/article/${article.slug}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (variant === "compact") {
    return (
      <article className="group py-4 border-b border-neutral-200 last:border-b-0">
        <a
          href={`/article/${article.slug}`}
          onClick={handleOpen}
          className={showThumb ? "flex items-start justify-between gap-4" : "block"}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-neutral-500 mb-1.5">
              <span className="font-semibold text-[#0A0A0A]">{article.categoryName}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={article.publishedAt}>{formatEditorialDate(article.publishedAt)}</time>
            </div>
            <h3 className="font-editorial text-base sm:text-lg font-bold leading-snug text-[#0A0A0A] group-hover:underline underline-offset-4 decoration-neutral-400">
              {article.title}
            </h3>
          </div>
          {showThumb && article.featuredImageUrl && (
            <div className="w-24 aspect-[16/10] shrink-0">
              <GyroTiltImage
                src={article.featuredImageUrl}
                alt={article.featuredImageAlt || article.title}
                fallbackTitle={article.categoryName}
                intensity={7}
                className="w-full h-full"
              />
            </div>
          )}
        </a>
      </article>
    );
  }

  return (
    <article
      className={`group flex flex-col ${
        variant === "featured" ? "md:grid md:grid-cols-12 md:gap-8 items-center" : ""
      }`}
    >
      <a
        href={`/article/${article.slug}`}
        onClick={handleOpen}
        className={`block ${
          variant === "featured"
            ? "md:col-span-7 w-full aspect-[16/10]"
            : "w-full aspect-[16/10] mb-4"
        }`}
      >
        <GyroTiltImage
          src={article.featuredImageUrl}
          alt={article.featuredImageAlt || article.title}
          fallbackTitle={article.categoryName}
          intensity={variant === "featured" ? 11 : 8}
          loading={variant === "featured" ? "eager" : "lazy"}
          className="w-full h-full"
        />
      </a>

      <div className={variant === "featured" ? "md:col-span-5 pt-4 md:pt-0" : "flex-1 flex flex-col"}>
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-neutral-500 mb-2">
          <span className="font-semibold text-[#0A0A0A]">{article.categoryName}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={article.publishedAt}>{formatEditorialDate(article.publishedAt)}</time>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{article.readingTimeMinutes} min read</span>
        </div>

        <a href={`/article/${article.slug}`} onClick={handleOpen} className="block">
          <h3
            className={`font-editorial font-bold text-[#0A0A0A] group-hover:underline underline-offset-4 decoration-neutral-400 ${
              variant === "featured"
                ? "text-2xl sm:text-3xl leading-[1.2] mb-3"
                : "text-xl leading-[1.28] mb-2"
            }`}
          >
            {article.title}
          </h3>
        </a>

        <p className="text-sm sm:text-[15px] text-neutral-600 leading-relaxed line-clamp-3">
          {article.summary}
        </p>
      </div>
    </article>
  );
};
