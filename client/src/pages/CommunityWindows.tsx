import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, Check, Copy, Heart, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useSiteContent } from "@/hooks/useSiteContent";
import { WindowFrame } from "./PublicWindows";

type Comment = { id: number; authorName: string; body: string; createdAt: string };
type HeartState = { count: number; liked: boolean };

function getVisitorId(): string {
  const key = "alto-refugio-community-visitor-v1";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
    const next = window.crypto.randomUUID();
    window.localStorage.setItem(key, next);
    return next;
  } catch {
    return window.crypto.randomUUID();
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((result as { error?: string }).error || "Não foi possível concluir. Tente novamente.");
  return result as T;
}

export function CommunityWindow() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [hearts, setHearts] = useState<HeartState>({ count: 0, liked: false });
  const [visitor, setVisitor] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [reacting, setReacting] = useState(false);

  useEffect(() => {
    const id = getVisitorId();
    setVisitor(id);
    void Promise.all([
      fetch("/api/community/comments", { cache: "no-store" }).then((response) => readJson<{ comments: Comment[] }>(response)),
      fetch(`/api/community/hearts?visitor=${encodeURIComponent(id)}`, { cache: "no-store" }).then((response) => readJson<HeartState>(response)),
    ]).then(([commentResult, heartResult]) => {
      setComments(commentResult.comments);
      setHearts(heartResult);
    }).catch(() => toast.error("Não foi possível carregar a comunidade."));
  }, []);

  const toggleHeart = async () => {
    if (!visitor || reacting) return;
    setReacting(true);
    try {
      const response = await fetch("/api/community/hearts", {
        method: hearts.liked ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitor }),
      });
      setHearts(await readJson<HeartState>(response));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível guardar o coração.");
    } finally {
      setReacting(false);
    }
  };

  const submitComment = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    try {
      const response = await fetch("/api/community/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, body }),
      });
      const result = await readJson<{ message: string }>(response);
      toast.success(result.message);
      setAuthorName("");
      setBody("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a mensagem.");
    } finally {
      setSending(false);
    }
  };

  return <WindowFrame title="Caminhamos juntos" eyebrow="Comunidade Alto Refúgio">
    <div className="community-welcome"><Sparkles size={19} /><p>Este espaço é para partilhar uma palavra de esperança, agradecer ou encorajar alguém com respeito.</p></div>
    <section className="heart-panel" aria-label="Apoiar a comunidade com um coração"><div><span className="devotional-reference">UM GESTO DE APOIO</span><h2>Se esta mensagem te fez bem, deixa um coração.</h2><p>É uma forma simples de mostrar que estás connosco.</p></div><button className={`heart-button${hearts.liked ? " is-liked" : ""}`} type="button" onClick={() => void toggleHeart()} disabled={!visitor || reacting} aria-pressed={hearts.liked}><Heart size={20} fill={hearts.liked ? "currentColor" : "none"} /> <span>{hearts.count}</span></button></section>
    <section className="community-comments" aria-labelledby="comments-heading"><div className="community-section-heading"><div><MessageCircle size={17} /><h2 id="comments-heading">Deixa uma mensagem</h2></div><span>até 500 caracteres</span></div><form className="community-form" onSubmit={(event) => void submitComment(event)}><label>O teu nome <span className="optional-label">(opcional)</span><input value={authorName} onChange={(event) => setAuthorName(event.target.value)} maxLength={60} placeholder="Como te podemos chamar?" /></label><label>A tua mensagem<textarea value={body} onChange={(event) => setBody(event.target.value)} minLength={2} maxLength={500} rows={4} placeholder="Partilha uma palavra de encorajamento…" required /></label><div className="comment-form-footer"><p><ShieldCheck size={14} /> As mensagens são revistas antes de aparecerem publicamente.</p><button className="admin-primary" type="submit" disabled={sending || body.trim().length < 2}>{sending ? "A enviar…" : "Enviar mensagem"} <ArrowUpRight size={14} /></button></div></form>
      <div className="approved-comments"><h3>Palavras da comunidade</h3>{comments.length ? comments.map((comment) => <article className="community-comment" key={comment.id}><span className="comment-avatar">{comment.authorName.slice(0, 1).toUpperCase()}</span><div><strong>{comment.authorName}</strong><p>{comment.body}</p><time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleDateString("pt-AO", { day: "numeric", month: "long", year: "numeric" })}</time></div></article>) : <p className="empty-comments">Ainda não há mensagens publicadas. Se quiseres, podes ser o primeiro.</p>}</div>
    </section>
    <div className="community-support-link"><p>Queres ajudar este espaço a continuar a crescer?</p><Link className="window-action" href="/apoio">Ajuda a comunidade a crescer <ArrowUpRight size={15} /></Link></div>
    <p className="community-note">As mensagens enviadas ficam pendentes até serem revistas. Não partilhes dados pessoais, informação financeira ou contactos privados.</p>
  </WindowFrame>;
}

export function SupportWindow() {
  const content = useSiteContent();
  const [copied, setCopied] = useState(false);
  const bankReady = Boolean(content.donationRecipient && content.donationBank && content.donationIban);
  const copyIban = async () => {
    try {
      await navigator.clipboard.writeText(content.donationIban);
      setCopied(true);
      toast.success("IBAN copiado.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Não foi possível copiar. Selecciona o IBAN e copia-o manualmente.");
    }
  };

  return <WindowFrame title="Ajuda a comunidade a crescer" eyebrow="Apoio voluntário">
    <p className="support-intro">Se este espaço te tem ajudado, podes contribuir voluntariamente para que continue a crescer.</p>
    <div className="support-purpose"><h2>O teu apoio ajuda-nos a</h2><ul><li>criar e partilhar novos conteúdos de fé e esperança;</li><li>manter e gerir os canais digitais da comunidade;</li><li>remunerar os profissionais que colaboram na produção e continuidade destes conteúdos.</li></ul></div>
    <p className="support-disclaimer">A contribuição é voluntária e não é necessária para aceder aos conteúdos. Agradecemos qualquer apoio, sem pressão.</p>
    {bankReady ? <section className="donation-details" aria-labelledby="donation-details-heading"><div className="donation-heading"><ShieldCheck size={18} /><div><span className="devotional-reference">DADOS DE TRANSFERÊNCIA</span><h2 id="donation-details-heading">Dados confirmados pelo Alto Refúgio</h2></div></div><dl><div><dt>Titular</dt><dd>{content.donationRecipient}</dd></div><div><dt>Banco</dt><dd>{content.donationBank}</dd></div><div className="iban-row"><dt>IBAN</dt><dd><code>{content.donationIban.replace(/(.{4})/g, "$1 ").trim()}</code><button type="button" onClick={() => void copyIban()} aria-label="Copiar IBAN">{copied ? <Check size={16} /> : <Copy size={16} />}</button></dd></div>{content.donationReference && <div><dt>Referência</dt><dd>{content.donationReference}</dd></div>}</dl><p>Antes de transferir, confirma sempre os dados e o titular com o Alto Refúgio.</p></section> : <section className="donation-pending"><ShieldCheck size={20} /><h2>Dados bancários em preparação</h2><p>Para proteger a comunidade, ainda não publicámos um IBAN sem confirmação do titular. Os dados de transferência serão apresentados aqui depois de validados.</p></section>}
    <p className="small-note">Para dúvidas sobre o apoio: <a href={`tel:${content.phone.replace(/[^+\d]/g, "")}`}>{content.phone}</a></p>
  </WindowFrame>;
}
