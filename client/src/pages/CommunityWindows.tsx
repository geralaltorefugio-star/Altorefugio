import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, Heart, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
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
  </WindowFrame>;
}
