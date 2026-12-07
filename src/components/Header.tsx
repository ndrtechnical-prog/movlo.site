import React, { useState } from "react";
import { Search, X, Menu } from "lucide-react";
import { SiteSettings } from "../types";

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  siteSettings: SiteSettings;
}

const NAV_ITEMS = [
  { label: "Top Stories", path: "/top-stories" },
  { label: "Gold & Markets", path: "/category/gold-markets" },
  { label: "Crypto & Binance", path: "/category/crypto-binance" },
  { label: "Tech & AI", path: "/category/artificial-intelligence" },
  { label: "Guides", path: "/category/how-to-guides" }
];

export const Header: React.FC<HeaderProps> = ({
  currentPath,
  onNavigate,
  siteSettings
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchOpen(false);
    setMobileMenuOpen(false);
    onNavigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleLinkClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-14 sm:h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Clean Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="lg:hidden p-2 -ml-2 text-neutral-800 hover:text-black cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <a
              href="/"
              onClick={(e) => handleLinkClick(e, "/")}
              className="font-editorial text-xl font-extrabold tracking-tight text-[#0A0A0A] whitespace-nowrap shrink-0"
            >
              {siteSettings.logoText || "MOVLO"}
            </a>
          </div>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.path === "/top-stories"
                  ? currentPath === "/top-stories" || currentPath === "/trending"
                  : currentPath.startsWith(item.path);
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className={`text-sm whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                    active
                      ? "border-[#0A0A0A] font-semibold text-[#0A0A0A]"
                      : "border-transparent font-medium text-neutral-600 hover:text-[#0A0A0A]"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single Search Control */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search stories"
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-neutral-700 hover:text-[#0A0A0A] hover:bg-neutral-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <form
            onSubmit={handleSearchSubmit}
            className="py-3 border-t border-neutral-200 flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gold prices, Bitcoin, PAXG, Fed news..."
              autoFocus
              className="w-full bg-transparent text-sm text-[#0A0A0A] placeholder:text-neutral-400 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#0A0A0A] text-white text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-3 border-t border-neutral-200 space-y-1">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, "/")}
              className={`block px-2 py-2.5 text-sm ${
                currentPath === "/"
                  ? "font-semibold text-[#0A0A0A] bg-neutral-100"
                  : "font-medium text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              Home
            </a>
            {NAV_ITEMS.map((item) => {
              const active = currentPath.startsWith(item.path);
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className={`block px-2 py-2.5 text-sm ${
                    active
                      ? "font-semibold text-[#0A0A0A] bg-neutral-100"
                      : "font-medium text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
};
