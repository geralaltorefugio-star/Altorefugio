export const DEFAULT_SITE_CONTENT = {
  siteName: "Alto Refúgio",
  headline: "Um lugar de fé, esperança e acolhimento.",
  intro: "Encontra uma palavra de encorajamento, um momento de oração e um espaço para renovar a esperança.",
  about: "O Alto Refúgio é um espaço de fé, esperança e acolhimento. Aqui partilhamos reflexões inspiradas na Bíblia e orações para acompanhar os diferentes momentos da vida. Que cada visita te traga paz e ânimo para o caminho.",
  phone: "+244 933761017",
  facebook: "https://www.facebook.com/altorefugio.ao",
  instagram: "https://www.instagram.com/altorefugio",
  tiktok: "https://www.tiktok.com/@altorefugio",
  donationRecipient: "",
  donationBank: "",
  donationIban: "",
  donationReference: "",
} as const;

export type SiteContent = { -readonly [Key in keyof typeof DEFAULT_SITE_CONTENT]: string };
