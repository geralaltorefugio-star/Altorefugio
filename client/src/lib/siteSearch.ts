import type { SiteContent } from "@shared/site";
import { meditations, prayers, reflections } from "@/data/spiritualContent";

export type SiteSearchResult = {
  title: string;
  type: string;
  excerpt: string;
  href: string;
};

type SearchDocument = SiteSearchResult & { text: string };

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-PT");
}

function makeExcerpt(value: string) {
  const plain = value.replace(/\s+/g, " ").trim();
  if (plain.length <= 132) return plain;
  return `${plain.slice(0, 129).trimEnd()}…`;
}

export function searchSite(query: string, content: SiteContent, homeText: string): SiteSearchResult[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const documents: SearchDocument[] = [
    { title: "Página inicial", type: "Início", href: "/", excerpt: "Fé, esperança e acolhimento.", text: `${content.siteName} ${content.headline} ${content.intro} ${homeText}` },
    { title: "Sobre o Alto Refúgio", type: "Página", href: "/sobre", excerpt: content.about, text: `${content.about} ${content.siteName}` },
    { title: "Contacto", type: "Página", href: "/contacto", excerpt: `Telefone ${content.phone}. Acompanhe as nossas páginas.`, text: `contacto telefone ${content.phone} Facebook Instagram TikTok ${content.facebook} ${content.instagram} ${content.tiktok}` },
    { title: "Comunidade", type: "Página", href: "/comunidade", excerpt: "Mensagens e saudações da comunidade Alto Refúgio.", text: "comunidade mensagens saudações partilha respeito encorajamento" },
    { title: "Bíblia", type: "Página", href: "/biblia", excerpt: "Leitura da Bíblia por livro, capítulo e versículo.", text: "Bíblia leitura livro capítulo versículo passagem referência bíblica" },
    { title: "Partilhar", type: "Página", href: "/partilhar", excerpt: "Partilha o Alto Refúgio com outras pessoas.", text: "partilhar compartilhar WhatsApp Facebook copiar ligação link" },
    { title: "Código QR", type: "Página", href: "/qrcode", excerpt: "Abre a ligação do Alto Refúgio através do código QR.", text: "código QR ligação site telemóvel" },
    ...meditations.map((item) => ({ title: item.title, type: "Palavra", href: "/palavra", excerpt: `${item.reference} — ${item.text}`, text: `${item.title} ${item.reference} ${item.text} ${item.practice}` })),
    ...prayers.map((item) => ({ title: item.title, type: "Oração", href: "/oracoes", excerpt: item.text, text: `${item.title} ${item.text}` })),
    ...reflections.map((item) => ({ title: item.title, type: "Reflexão", href: "/reflexoes", excerpt: `${item.reference} — ${item.text}`, text: `${item.title} ${item.reference} ${item.text}` })),
  ];

  return documents
    .map((document) => {
      const title = normalize(document.title);
      const searchableText = normalize(`${document.title} ${document.text} ${document.excerpt} ${document.type}`);
      if (!terms.every((term) => searchableText.includes(term))) return null;
      const score = terms.reduce((total, term) => total + (title.includes(term) ? 8 : 0) + (searchableText.match(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"))?.length ?? 0), 0);
      return { result: { title: document.title, type: document.type, excerpt: makeExcerpt(document.excerpt), href: document.href }, score };
    })
    .filter((item): item is { result: SiteSearchResult; score: number } => item !== null)
    .sort((a, b) => b.score - a.score || a.result.title.localeCompare(b.result.title, "pt-PT"))
    .slice(0, 8)
    .map((item) => item.result);
}
