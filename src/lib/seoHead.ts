const SITE_ORIGIN = "https://movlo.site";

function setMetaTag(attrName: "name" | "property", attrValue: string, content: string) {
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function removeMetaTag(attrName: "name" | "property", attrValue: string) {
  const el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (el) el.remove();
}

function setCanonicalLink(href: string) {
  let el = document.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function setJsonLdGraph(graph: object[]) {
  let script = document.getElementById("movlo-jsonld");
  if (!script) {
    script = document.createElement("script");
    script.id = "movlo-jsonld";
    script.setAttribute("type", "application/ld+json");
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph
  });
}

export function toAbsoluteAssetUrl(imageUrl?: string): string {
  if (!imageUrl) return `${SITE_ORIGIN}/assets/editorial/3d/gold-bullion-3d.jpg`;
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) return imageUrl;
  return `${SITE_ORIGIN}${imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`}`;
}

export function applySeoHead(params: {
  title: string;
  description: string;
  path: string;
  ogType?: "website" | "article";
  imageUrl?: string;
  imageAlt?: string;
  keywords?: string[];
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  noindex?: boolean;
  jsonLdGraph?: object[];
}) {
  document.title = params.title;
  const canonical = `${SITE_ORIGIN}${params.path.startsWith("/") ? params.path : `/${params.path}`}`;
  const absoluteImage = toAbsoluteAssetUrl(params.imageUrl);
  const imgAlt = params.imageAlt || params.title;

  setMetaTag("name", "description", params.description);
  if (params.keywords && params.keywords.length > 0) {
    setMetaTag("name", "keywords", params.keywords.join(", "));
  }
  setMetaTag(
    "name",
    "robots",
    params.noindex
      ? "noindex, nofollow"
      : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
  );
  setMetaTag("property", "og:title", params.title);
  setMetaTag("property", "og:description", params.description);
  setMetaTag("property", "og:type", params.ogType || "website");
  setMetaTag("property", "og:url", canonical);
  setMetaTag("property", "og:image", absoluteImage);
  setMetaTag("property", "og:image:alt", imgAlt);
  setMetaTag("name", "twitter:title", params.title);
  setMetaTag("name", "twitter:description", params.description);
  setMetaTag("name", "twitter:image", absoluteImage);
  setMetaTag("name", "twitter:image:alt", imgAlt);

  if (params.ogType === "article") {
    if (params.publishedTime) {
      setMetaTag("property", "article:published_time", params.publishedTime);
    }
    if (params.modifiedTime || params.publishedTime) {
      setMetaTag(
        "property",
        "article:modified_time",
        params.modifiedTime || params.publishedTime || ""
      );
    }
    if (params.section) {
      setMetaTag("property", "article:section", params.section);
    }
  } else {
    removeMetaTag("property", "article:published_time");
    removeMetaTag("property", "article:modified_time");
    removeMetaTag("property", "article:section");
  }

  setCanonicalLink(canonical);

  if (params.jsonLdGraph && params.jsonLdGraph.length > 0) {
    setJsonLdGraph(params.jsonLdGraph);
  }
}
