import { useEffect, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { ArrowLeft, ArrowUpRight, Copy, Download, QrCode, Share2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useSiteContent } from "@/hooks/useSiteContent";
import Home, { socialDestinations } from "./Home";

export const OFFICIAL_SITE_URL = "https://altorefugio-5pqruxzq.manus.space";

async function copySiteLink() {
  try {
    await navigator.clipboard.writeText(OFFICIAL_SITE_URL);
  } catch {
    const input = document.createElement("textarea");
    input.value = OFFICIAL_SITE_URL;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.append(input);
    input.select();
    const copied = document.execCommand("copy");
    input.remove();
    if (!copied) throw new Error("copy failed");
  }
  toast.success("Link copiado.");
}

export function WindowFrame({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  const [, navigate] = useLocation();
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);
  return (
    <>
    <div className="route-underlay" aria-hidden="true"><Home /></div>
    <div className="window-scrim">
      <section className="page-window" role="dialog" aria-modal="true" aria-labelledby="window-title">
        <button className="window-back" type="button" onClick={() => navigate("/")}><ArrowLeft size={17} /> Voltar</button>
        <div className="window-content">
          <p className="eyebrow"><span className="eyebrow-mark" /> {eyebrow}</p>
          <h1 id="window-title">{title}</h1>
          {children}
        </div>
      </section>
    </div>
    </>
  );
}

export function AboutWindow() {
  const content = useSiteContent();
  return (
    <WindowFrame title={`Sobre ${content.siteName}`} eyebrow="A nossa marca">
      <div className="window-copy">
        <p>{content.about}</p>
        <p>Para informações adicionais, fale directamente connosco. Os dados publicados nesta página podem ser actualizados pela administração do site.</p>
      </div>
      <Link className="window-action" href="/contacto">Ver contactos <ArrowUpRight size={15} /></Link>
    </WindowFrame>
  );
}

export function ContactWindow() {
  const content = useSiteContent();
  const phoneHref = `tel:${content.phone.replace(/[^+\d]/g, "")}`;
  return (
    <WindowFrame title="Contacte-nos" eyebrow="Alto Refúgio / Contacto">
      <div className="window-contact-card">
        <span className="location-label">Telefone</span>
        <a href={phoneHref} className="window-phone">{content.phone}<ArrowUpRight size={17} /></a>
        <span className="location-label">Localização</span>
        <p>{content.address}</p>
      </div>
      <div className="window-socials">
        <span className="location-label">Redes sociais</span>
        {socialDestinations(content).map((social) => (
          <a key={social.label} href={social.href} target="_blank" rel="noreferrer">{social.label}<ArrowUpRight size={14} /></a>
        ))}
      </div>
    </WindowFrame>
  );
}

export function ShareWindow() {
  const shareText = `Alto Refúgio — ${OFFICIAL_SITE_URL}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const facebook = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(OFFICIAL_SITE_URL)}`;

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Alto Refúgio", text: "Visite o site do Alto Refúgio.", url: OFFICIAL_SITE_URL });
        toast.success("Partilha concluída.");
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Não foi possível partilhar agora.");
      }
    } else {
      await copySiteLink();
    }
  };

  return (
    <WindowFrame title="Partilhar site" eyebrow="Alto Refúgio / Partilha">
      <p className="window-intro">Envie o link do Alto Refúgio ou copie-o para a biografia das suas redes sociais.</p>
      <div className="share-options">
        <a className="share-option" href={whatsapp} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={15} /></a>
        <a className="share-option" href={facebook} target="_blank" rel="noreferrer">Facebook <ArrowUpRight size={15} /></a>
        <button className="share-option" type="button" onClick={() => void nativeShare()}>Outras aplicações <Share2 size={15} /></button>
        <button className="share-option" type="button" onClick={() => void copySiteLink()}>Copiar link <Copy size={15} /></button>
        <Link className="share-option" href="/qrcode">Gerar QR Code <QrCode size={15} /></Link>
      </div>
      <p className="official-link">{OFFICIAL_SITE_URL}</p>
    </WindowFrame>
  );
}

export function QrWindow() {
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(OFFICIAL_SITE_URL, {
      width: 512,
      margin: 3,
      errorCorrectionLevel: "M",
      color: { dark: "#1a0003", light: "#f7f1e9" },
    }).then((url) => { if (active) setImage(url); })
      .catch(() => toast.error("Não foi possível gerar o QR Code."));
    return () => { active = false; };
  }, []);

  const shareQr = async () => {
    if (!image) return;
    setBusy(true);
    try {
      const response = await fetch(image);
      const blob = await response.blob();
      const file = new File([blob], "alto-refugio-qr.png", { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Alto Refúgio", text: OFFICIAL_SITE_URL });
        toast.success("QR Code partilhado.");
      } else {
        await copySiteLink();
        toast.message("Este dispositivo não partilha imagens. Copiámos o link do site.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Não foi possível partilhar o QR Code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <WindowFrame title="QR Code do site" eyebrow="Alto Refúgio / QR Code">
      <p className="window-intro">Este QR Code é gerado neste dispositivo e abre o domínio oficial do Alto Refúgio.</p>
      <div className="qr-card">
        {image ? <img src={image} alt="QR Code para o site oficial Alto Refúgio" /> : <p>A gerar QR Code…</p>}
        <code>{OFFICIAL_SITE_URL}</code>
      </div>
      <div className="share-options qr-actions">
        {image && <a className="share-option" href={image} download="alto-refugio-qr.png">Descarregar PNG <Download size={15} /></a>}
        <button className="share-option" type="button" disabled={!image || busy} onClick={() => void shareQr()}>{busy ? "A partilhar…" : "Partilhar QR Code"} <Share2 size={15} /></button>
        <button className="share-option" type="button" onClick={() => void copySiteLink()}>Copiar link <Copy size={15} /></button>
      </div>
    </WindowFrame>
  );
}
