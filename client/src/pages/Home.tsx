import { useEffect } from "react";
import { ArrowUpRight, BookOpen, HeartHandshake, Moon, Share2, Sparkles, Sun } from "lucide-react";
import { Link } from "wouter";
import { useTheme } from "@/contexts/ThemeContext";
import { useSiteContent } from "@/hooks/useSiteContent";

export function socialDestinations(content: ReturnType<typeof useSiteContent>) {
  return [
    { label: "Facebook", href: content.facebook },
    { label: "Instagram", href: content.instagram },
    { label: "TikTok", href: content.tiktok },
  ].filter((item) => item.href);
}

export default function Home() {
  const content = useSiteContent();
  const { theme, toggleTheme } = useTheme();
  const phoneHref = `tel:${content.phone.replace(/[^+\d]/g, "")}`;
  const socials = socialDestinations(content);

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(".reveal-title, .reveal-card, .reveal-button, .reveal-scene");
    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14 });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" href="/" aria-label={`${content.siteName} — página inicial`}>
          <img src="/alto-refugio-logo.png" alt={content.siteName} width="1527" height="671" />
        </Link>
        <nav className="main-nav" aria-label="Navegação principal">
          <Link href="/">Início</Link><Link href="/sobre">Sobre</Link><Link href="/palavra">Palavra</Link><Link href="/oracoes">Orações</Link><Link href="/reflexoes">Reflexões</Link><Link href="/contacto">Contacto</Link>
        </nav>
        <div className="header-actions">
          <button className="theme-toggle" type="button" aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo escuro"} onClick={toggleTheme}>
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="intro">
          <p className="eyebrow"><span className="eyebrow-mark" /> {content.siteName} <span className="eyebrow-divider">/</span> Fé e esperança</p>
          <h1 className="reveal-title">{content.headline}</h1>
          <p className="intro-copy">{content.intro}</p>
          <div className="intro-actions">
            <Link className="text-link reveal-button" href="/sobre">Conhece o Alto Refúgio <ArrowUpRight size={15} aria-hidden="true" /></Link>
            <Link className="share-shortcut reveal-button" href="/partilhar"><Share2 size={14} /> Partilhar</Link>
          </div>
        </section>

        <section className="contact-card reveal-card" aria-labelledby="contact-title">
          <div className="card-topline"><span className="card-label">Estamos por aqui</span><span className="card-index">01</span></div>
          <h2 id="contact-title">Um espaço de<br /><em>fé e acolhimento.</em></h2>
          <a className="phone-number" href={phoneHref} aria-label={`Contactar ${content.phone}`}><span>{content.phone}</span><ArrowUpRight size={18} strokeWidth={1.6} aria-hidden="true" /></a>
          <div className="card-rule" />
          <div className="location-row"><span className="location-icon"><span aria-hidden="true">⌖</span></span><div><span className="location-label">Localização</span><p>{content.address}</p></div></div>
          {socials.length > 0 && <div className="socials"><span className="location-label social-title">Acompanhe as nossas páginas</span><div className="social-buttons">{socials.map((social) => <a key={social.label} href={social.href} target="_blank" rel="noreferrer" aria-label={`${content.siteName} no ${social.label}`}>{social.label}<ArrowUpRight size={12} strokeWidth={1.8} aria-hidden="true" /></a>)}</div></div>}
        </section>
      </main>

      <section className="faith-scene reveal-scene" aria-label="Uma paisagem tranquila ao nascer do sol">
        <div className="faith-scene-copy"><p className="scene-kicker">Um instante de silêncio</p><h2>Encontra descanso.<br /><em>Renova a esperança.</em></h2><Link className="scene-link" href="/reflexoes">Fazer uma pausa <ArrowUpRight size={15} /></Link></div>
      </section>

      <section className="faith-content" aria-labelledby="faith-heading">
        <div className="section-heading"><p className="eyebrow"><span className="eyebrow-mark" /> Um caminho de fé</p><h2 id="faith-heading" className="reveal-title">Palavras que acompanham o teu dia</h2><p>Pequenas leituras e orações para os momentos simples e os dias mais difíceis.</p></div>
        <div className="faith-cards">
          <Link className="faith-card reveal-card" href="/palavra"><span className="faith-icon"><BookOpen size={19} /></span><span className="faith-label">LEITURA BÍBLICA</span><h3>Uma palavra para hoje</h3><p>Encontra encorajamento nas Escrituras e leva uma ideia contigo.</p><span className="faith-card-link">Ler palavras <ArrowUpRight size={14} /></span></Link>
          <Link className="faith-card reveal-card" href="/oracoes"><span className="faith-icon"><HeartHandshake size={19} /></span><span className="faith-label">MOMENTO DE ORAÇÃO</span><h3>Orações para o caminho</h3><p>Ora pela tua família, pede força ou agradece por este novo dia.</p><span className="faith-card-link">Encontrar uma oração <ArrowUpRight size={14} /></span></Link>
          <Link className="faith-card reveal-card" href="/reflexoes"><span className="faith-icon"><Sparkles size={19} /></span><span className="faith-label">PAUSA E REFLEXÃO</span><h3>Um pouco de silêncio</h3><p>Três perguntas simples para olhar para o dia com mais esperança.</p><span className="faith-card-link">Reflectir <ArrowUpRight size={14} /></span></Link>
        </div>
        <p className="faith-verse">Uma pausa, uma oração, um novo começo.</p>
      </section>

      <footer className="site-footer"><span>{content.siteName}</span><span className="footer-note">Fé, esperança e acolhimento.</span><span>© {new Date().getFullYear()}</span></footer>
    </div>
  );
}
