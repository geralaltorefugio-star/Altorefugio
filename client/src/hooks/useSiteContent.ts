import { useEffect, useState } from "react";
import { DEFAULT_SITE_CONTENT, type SiteContent } from "@shared/site";

export function useSiteContent() {
  const [content, setContent] = useState<SiteContent>({ ...DEFAULT_SITE_CONTENT });

  useEffect(() => {
    let active = true;
    const load = () => {
      void fetch("/api/site/content", { cache: "no-store" })
        .then((response) => response.ok ? response.json() as Promise<SiteContent> : null)
        .then((result) => { if (active && result) setContent({ ...DEFAULT_SITE_CONTENT, ...result }); })
        .catch(() => undefined);
    };
    load();
    window.addEventListener("site-content-updated", load);
    return () => {
      active = false;
      window.removeEventListener("site-content-updated", load);
    };
  }, []);

  return content;
}
