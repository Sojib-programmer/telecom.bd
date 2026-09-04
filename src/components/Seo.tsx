import { useEffect } from "react";

interface SeoProps {
  title: string;
  description: string;
  path: string;
  ogType?: string;
  image?: string;
  jsonLd?: Record<string, unknown>;
  noIndex?: boolean;
}


function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function Seo({ title, description, path, ogType, image, jsonLd, noIndex }: SeoProps) {
  const url = `https://telecom.bd${path}`;
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : null;

  useEffect(() => {
    document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    if (ogType) setMeta("property", "og:type", ogType);
    if (image) {
      const abs = image.startsWith("http") ? image : `https://telecom.bd${image}`;
      setMeta("property", "og:image", abs);
      setMeta("name", "twitter:image", abs);
      setMeta("name", "twitter:card", "summary_large_image");
    }

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;

    const existingRobots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (noIndex) {
      setMeta("name", "robots", "noindex, nofollow");
    } else if (existingRobots) {
      existingRobots.remove();
    }
  }, [title, description, url, ogType, image, noIndex]);


  useEffect(() => {
    if (!jsonLdText) return;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset.seo = "route";
    script.textContent = jsonLdText;
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [jsonLdText]);


  return null;
}
