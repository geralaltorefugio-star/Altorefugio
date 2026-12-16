import { ArrowUpRight, MapPin } from "lucide-react";

const phoneLabel = "+244 933761017";
const phoneHref = "tel:+244933761017";
const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/altorefugio.ao" },
  { label: "Instagram", href: "https://www.instagram.com/altorefugio" },
  { label: "TikTok", href: "https://www.tiktok.com/@altorefugio" },
];

export default function Home() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Alto Refúgio — página inicial">
          <img
            src="/alto-refugio-logo.png"
            alt="Alto Refúgio"
            width="1527"
            height="671"
          />
        </a>
        <a className="header-call" href={phoneHref} aria-label={`Ligar para ${phoneLabel}`}>
          <span>Ligar</span>
          <ArrowUpRight size={15} strokeWidth={1.7} aria-hidden="true" />
        </a>
      </header>

      <main className="main-content">
        <section className="intro" aria-labelledby="intro-title">
          <p className="eyebrow"><span className="eyebrow-mark" /> Alto Refúgio <span className="eyebrow-divider">/</span> Contacto</p>
          <h1 id="intro-title">Estamos por aqui.</h1>
          <p className="intro-copy">
            Entre em contacto connosco ou consulte a informação de localização.
          </p>
          <a className="text-link" href={phoneHref}>
            Fale connosco <ArrowUpRight size={15} strokeWidth={1.7} aria-hidden="true" />
          </a>
        </section>

        <section className="contact-card" aria-labelledby="contact-title">
          <div className="card-topline">
            <span className="card-label">Contacto direto</span>
            <span className="card-index">01</span>
          </div>
          <h2 id="contact-title">Um telefonema<br /><em>e está feito.</em></h2>
          <a className="phone-number" href={phoneHref}>
            <span>{phoneLabel}</span>
            <ArrowUpRight size={18} strokeWidth={1.6} aria-hidden="true" />
          </a>
          <div className="card-rule" />
          <div className="location-row">
            <span className="location-icon"><MapPin size={17} strokeWidth={1.6} aria-hidden="true" /></span>
            <div>
              <span className="location-label">Localização</span>
              <p>Morada por confirmar</p>
            </div>
          </div>
          <div className="socials" aria-label="Redes sociais Alto Refúgio">
            <span className="location-label social-title">Siga-nos</span>
            <div className="social-buttons">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Alto Refúgio no ${social.label}`}
                >
                  {social.label}
                  <ArrowUpRight size={12} strokeWidth={1.8} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <span>Alto Refúgio</span>
        <span className="footer-note">Um telefonema e está feito.</span>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
