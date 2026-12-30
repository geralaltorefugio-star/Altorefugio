import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Heart, HeartHandshake, Menu, MessageCircle, Moon, Search, Sparkles, Sun, X } from "lucide-react";
import { Link } from "wouter";
import { useTheme } from "@/contexts/ThemeContext";
import { useSiteContent } from "@/hooks/useSiteContent";
import { searchSite } from "@/lib/siteSearch";

export function socialDestinations(content: ReturnType<typeof useSiteContent>) {
  return [
    { label: "Facebook", href: content.facebook },
    { label: "Instagram", href: content.instagram },
    { label: "TikTok", href: content.tiktok },
  ].filter((item) => item.href);
}

export function ContactDetails({ home = false }: { home?: boolean }) {
  const content = useSiteContent();
  const phoneHref = `tel:${content.phone.replace(/[^+\d]/g, "")}`;
  const socials = socialDestinations(content);

  return <>
    <div className={home ? "home-contact-phone" : "window-contact-card"}>
      <span className="location-label">Telefone</span>
      <a href={phoneHref} className={home ? "phone-number" : "window-phone"}>{content.phone}<ArrowUpRight size={17} aria-hidden="true" /></a>
    </div>
    <div className={home ? "socials" : "window-socials"}>
      <span className={home ? "location-label social-title" : "location-label"}>Acompanhe as nossas páginas</span>
      {home ? <div className="social-buttons">{socials.map((social) => <a key={social.label} href={social.href} target="_blank" rel="noreferrer" aria-label={`${content.siteName} no ${social.label}`}>{social.label}<ArrowUpRight size={12} strokeWidth={1.8} aria-hidden="true" /></a>)}</div>
        : socials.map((social) => <a key={social.label} href={social.href} target="_blank" rel="noreferrer">{social.label}<ArrowUpRight size={14} aria-hidden="true" /></a>)}
    </div>
  </>;
}

const dailyPractices = [
  { number: "01", title: "Começa com calma", text: "Reserva um minuto para respirar e agradecer antes de começares as tarefas." },
  { number: "02", title: "Escuta com atenção", text: "Oferece a alguém a tua presença, sem pressa de encontrar uma resposta." },
  { number: "03", title: "Partilha o bem", text: "Uma palavra de encorajamento pode chegar a alguém no momento certo." },
  { number: "04", title: "Descansa sem culpa", text: "Faz uma pausa. Cuidar das tuas forças também faz parte do caminho." },
];

export default function Home() {
  const content = useSiteContent();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const searchableHomeText = useMemo(() => {
    if (!searchOpen || typeof document === "undefined") return "";
    return Array.from(document.querySelectorAll<HTMLElement>(".site-shell > main, .site-shell > section, .site-shell > footer"))
      .map((element) => element.innerText || element.textContent || "")
      .join(" ");
  }, [searchOpen, content]);
  const searchResults = useMemo(() => searchSite(searchQuery, content, searchableHomeText), [searchQuery, content, searchableHomeText]);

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

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen]);

  return (
    <div className="site-shell">
      <header className={`site-header${menuOpen ? " menu-open" : ""}`}>
        <Link className="brand" href="/" aria-label={`${content.siteName} — página inicial`}><img src="/alto-refugio-logo-transparent.png" alt={content.siteName} width="1527" height="671" /></Link>
        <button className="menu-toggle" type="button" onClick={() => { setMenuOpen((open) => !open); setSearchOpen(false); }} aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        <nav className={`main-nav${menuOpen ? " is-open" : ""}`} aria-label="Navegação principal">
          <Link onClick={() => setMenuOpen(false)} href="/">Início</Link><Link onClick={() => setMenuOpen(false)} href="/sobre">Sobre</Link><Link onClick={() => setMenuOpen(false)} href="/palavra">Palavra</Link><Link onClick={() => setMenuOpen(false)} href="/oracoes">Orações</Link><Link onClick={() => setMenuOpen(false)} href="/reflexoes">Reflexões</Link><Link onClick={() => setMenuOpen(false)} href="/comunidade">Comunidade</Link><Link onClick={() => setMenuOpen(false)} href="/contacto">Contacto</Link><Link onClick={() => setMenuOpen(false)} href="/biblia">Bíblia</Link>
        </nav>
        <div className="header-actions">
          <button className="search-toggle" type="button" onClick={() => { setMenuOpen(false); setSearchOpen((open) => !open); }} aria-label={searchOpen ? "Fechar pesquisa" : "Pesquisar no site"} aria-expanded={searchOpen} aria-controls="site-search-panel" title="Pesquisar no site"><Search size={18} aria-hidden="true" /></button>
          <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"} aria-pressed={theme === "dark"} title={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}>{theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}</button>
          {searchOpen && <section className="site-search-panel" id="site-search-panel" role="dialog" aria-label="Pesquisa do site">
            <div className="site-search-field">
              <label className="site-search-label" htmlFor="site-search-input">Pesquisar conteúdos do Alto Refúgio</label>
              <Search size={17} aria-hidden="true" />
              <input ref={searchInputRef} id="site-search-input" className="site-search-input" type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Pesquisar no site…" autoComplete="off" />
              <button type="button" className="site-search-close" onClick={() => setSearchOpen(false)} aria-label="Fechar pesquisa"><X size={17} aria-hidden="true" /></button>
            </div>
            <div className="site-search-results" aria-live="polite">
              {!searchQuery.trim() ? <p className="site-search-message">Pesquisa páginas, leituras, orações e reflexões.</p> : searchResults.length > 0 ? <ul>{searchResults.map((result, index) => <li key={`${result.href}-${result.title}-${index}`}><Link className="site-search-result" href={result.href} onClick={() => { setSearchOpen(false); setSearchQuery(""); }}><span className="site-search-type">{result.type}</span><strong>{result.title}</strong><span className="site-search-excerpt">{result.excerpt}</span><ArrowUpRight size={15} aria-hidden="true" /></Link></li>)}</ul> : <p className="site-search-message">Não encontrámos resultados para esta pesquisa.</p>}
            </div>
          </section>}
        </div>
      </header>

      <main className="main-content">
        <section className="intro">
          <p className="eyebrow"><span className="eyebrow-mark" /> {content.siteName} <span className="eyebrow-divider">/</span> Fé e esperança</p>
          <h1 className="reveal-title">{content.headline}</h1>
          <p className="intro-copy">{content.intro}</p>
          <div className="intro-actions"><Link className="text-link reveal-button" href="/sobre">Conhece o Alto Refúgio <ArrowUpRight size={15} aria-hidden="true" /></Link></div>
        </section>
        <figure className="hero-visual reveal-card">
          <img src="/altorefugio-hero.webp" alt="Caminho de pedra numa paisagem serena ao nascer do sol, com uma cruz ao longe" fetchPriority="high" />
        </figure>
      </main>

      <section className="faith-scene reveal-scene" aria-label="Convite a um instante de silêncio e esperança"><div className="faith-scene-copy"><p className="scene-kicker">Um instante de silêncio</p><h2>Encontra descanso.<br /><em>Renova a esperança.</em></h2><Link className="scene-link" href="/reflexoes">Fazer uma pausa <ArrowUpRight size={15} /></Link></div></section>

      <section className="faith-content" aria-labelledby="faith-heading">
        <div className="section-heading"><p className="eyebrow"><span className="eyebrow-mark" /> Um caminho de fé</p><h2 id="faith-heading" className="reveal-title">Palavras que <span className="accent-electric">acompanham</span> o teu dia</h2><p>Leituras, orações e reflexões para os momentos simples e os dias mais difíceis.</p></div>
        <div className="faith-cards">
          <Link className="faith-card reveal-card" href="/palavra"><span className="faith-icon"><BookOpen size={19} /></span><span className="faith-label">LEITURA BÍBLICA</span><h3>Uma palavra para hoje</h3><p>Encontra encorajamento nas Escrituras e leva uma ideia contigo.</p><span className="faith-card-link">Ler palavras <ArrowUpRight size={14} /></span></Link>
          <Link className="faith-card reveal-card" href="/oracoes"><span className="faith-icon"><HeartHandshake size={19} /></span><span className="faith-label">MOMENTO DE ORAÇÃO</span><h3>Orações para o caminho</h3><p>Ora pela tua família, pede força ou agradece por este novo dia.</p><span className="faith-card-link">Encontrar uma oração <ArrowUpRight size={14} /></span></Link>
          <Link className="faith-card reveal-card" href="/reflexoes"><span className="faith-icon"><Sparkles size={19} /></span><span className="faith-label">PAUSA E REFLEXÃO</span><h3>Um pouco de silêncio</h3><p>Perguntas simples para olhar para o dia com mais esperança.</p><span className="faith-card-link">Reflectir <ArrowUpRight size={14} /></span></Link>
        </div>
      </section>

      <section className="editorial-feature bible-feature">
        <div className="editorial-image reveal-card"><img src="/alto-refugio-biblia.webp" alt="Bíblia aberta à luz tranquila da manhã" loading="lazy" /></div>
        <div className="editorial-copy"><p className="eyebrow"><span className="eyebrow-mark" /> PARA LER COM CALMA</p><h2 className="reveal-title">A <span className="accent-electric">esperança</span> também cresce no silêncio.</h2><p>Uma passagem lida devagar pode abrir espaço para uma pergunta, uma oração ou uma nova forma de olhar para o dia.</p><blockquote>“Entrega o teu caminho ao Senhor; confia nele.”<cite>Salmo 37:5</cite></blockquote><Link className="text-link" href="/palavra">Escolher uma leitura <ArrowUpRight size={15} /></Link></div>
      </section>

      <section className="prayer-feature">
        <div className="prayer-feature-copy"><p className="eyebrow"><span className="eyebrow-mark" /> UMA ORAÇÃO SIMPLES</p><h2 className="reveal-title">Para os dias em que faltam palavras.</h2><p>“Senhor, acompanha-me hoje. Dá-me serenidade para aceitar o que não posso mudar, coragem para fazer o que está ao meu alcance e um coração atento a quem caminha comigo. Ámen.”</p><Link className="window-action" href="/oracoes">Ler mais orações <ArrowUpRight size={15} /></Link></div>
        <div className="prayer-image reveal-card"><img src="/alto-refugio-oracao.webp" alt="Mãos juntas num momento de oração" loading="lazy" /></div>
      </section>

      <section className="daily-practices" aria-labelledby="practice-heading"><div className="section-heading"><p className="eyebrow"><span className="eyebrow-mark" /> PEQUENOS GESTOS</p><h2 id="practice-heading" className="reveal-title">A fé também se vive no dia-a-dia.</h2><p>Quatro formas simples de levar esperança para os encontros de cada dia.</p></div><div className="practice-grid">{dailyPractices.map((item) => <article className="practice-card reveal-card" key={item.number}><span>{item.number}</span><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></section>

      <section className="hope-banner reveal-scene"><img src="/alto-refugio-caminho.webp" alt="Caminho verde iluminado pela luz do fim da tarde" loading="lazy" /><div><p className="scene-kicker">CONTINUA A CAMINHAR</p><h2>Um passo de cada vez.<br /><em>Com esperança.</em></h2><Link className="scene-link" href="/reflexoes">Fazer uma pausa <ArrowUpRight size={15} /></Link></div></section>

      <section className="community-invite"><div className="community-invite-icon"><Heart size={20} /></div><div><p className="eyebrow"><span className="eyebrow-mark" /> PARTILHA COM RESPEITO</p><h2>Uma palavra tua pode <span className="accent-electric">encorajar</span> alguém.</h2><p>Lê as mensagens da comunidade ou deixa uma saudação para outra pessoa.</p></div><Link className="window-action" href="/comunidade">Visitar a comunidade <MessageCircle size={15} /></Link></section>

      <p className="faith-verse">Uma pausa, uma oração, um novo começo.</p>
      <section className="home-contact" aria-labelledby="contact-title">
        <div className="contact-card reveal-card">
          <div className="card-topline"><span className="card-label">Estamos por aqui</span></div>
          <h2 id="contact-title">Um espaço de<br /><em>fé e acolhimento.</em></h2>
          <ContactDetails home />
        </div>
      </section>
      <footer className="site-footer"><span>{content.siteName}</span><span className="footer-note">Fé, esperança e acolhimento.</span><span>© {new Date().getFullYear()}</span></footer>
    </div>
  );
}
