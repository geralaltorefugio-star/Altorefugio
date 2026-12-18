import { useEffect, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { ArrowLeft, Check, ExternalLink, LogOut, Save, Trash2, X } from "lucide-react";
import { DEFAULT_SITE_CONTENT, type SiteContent } from "@shared/site";

const emptyAuth = { email: "", csrfToken: "" };
type ApiError = { error?: string };
type PendingComment = { id: number; authorName: string; body: string; createdAt: string };

async function responseError(response: Response) {
  const payload = await response.json().catch(() => ({})) as ApiError;
  return payload.error || "Não foi possível concluir. Tente novamente.";
}

export default function Admin() {
  const [auth, setAuth] = useState(emptyAuth);
  const [checking, setChecking] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [content, setContent] = useState<SiteContent>({ ...DEFAULT_SITE_CONTENT });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pendingComments, setPendingComments] = useState<PendingComment[]>([]);

  const loadContent = async () => {
    setLoadingContent(true);
    try {
      const response = await fetch("/api/admin/content", { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response));
      setContent({ ...DEFAULT_SITE_CONTENT, ...await response.json() as SiteContent });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível carregar o conteúdo.");
    } finally { setLoadingContent(false); }
  };

  const loadPendingComments = async () => {
    try {
      const response = await fetch("/api/admin/comments", { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response));
      const result = await response.json() as { comments: PendingComment[] };
      setPendingComments(result.comments);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível carregar as mensagens.");
    }
  };

  useEffect(() => {
    document.title = "Administração | Alto Refúgio";
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) { meta = document.createElement("meta"); meta.name = "robots"; document.head.append(meta); }
    meta.content = "noindex, nofollow, noarchive";
    let active = true;
    void fetch("/api/admin/me", { credentials: "include", cache: "no-store" })
      .then(async (response) => response.ok ? await response.json() as { admin: { email: string }; csrfToken: string } : null)
      .then((result) => {
        if (!active || !result) return;
        setAuth({ email: result.admin.email, csrfToken: result.csrfToken });
        setLoggedIn(true);
        void loadContent();
        void loadPendingComments();
      }).catch(() => undefined).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      const response = await fetch("/api/admin/login", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      if (!response.ok) throw new Error(await responseError(response));
      const result = await response.json() as { admin: { email: string }; csrfToken: string };
      setAuth({ email: result.admin.email, csrfToken: result.csrfToken }); setLoggedIn(true); setPassword("");
      toast.success("Sessão iniciada."); await loadContent(); await loadPendingComments();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível iniciar sessão."); }
    finally { setSaving(false); }
  };

  const handleSaveContent = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      const response = await fetch("/api/admin/content", { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json", "X-CSRF-Token": auth.csrfToken }, body: JSON.stringify(content) });
      if (!response.ok) throw new Error(await responseError(response));
      toast.success("Conteúdo guardado e actualizado no site."); window.dispatchEvent(new Event("site-content-updated"));
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível guardar as alterações."); }
    finally { setSaving(false); }
  };

  const handleCredentials = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      const response = await fetch("/api/admin/credentials", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json", "X-CSRF-Token": auth.csrfToken }, body: JSON.stringify({ email: newEmail, currentPassword, newPassword }) });
      if (!response.ok) throw new Error(await responseError(response));
      toast.success("Credenciais actualizadas. Inicie sessão novamente."); setLoggedIn(false); setAuth(emptyAuth); setEmail(newEmail); setCurrentPassword(""); setNewPassword("");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível actualizar as credenciais."); }
    finally { setSaving(false); }
  };

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/admin/logout", { method: "POST", credentials: "include", headers: { "X-CSRF-Token": auth.csrfToken } });
      if (!response.ok) throw new Error(await responseError(response));
      toast.success("Sessão terminada.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível terminar a sessão."); }
    finally { setLoggedIn(false); setAuth(emptyAuth); }
  };

  const moderateComment = async (id: number, status: "approved" | "rejected") => {
    try {
      const response = await fetch(`/api/admin/comments/${id}`, { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json", "X-CSRF-Token": auth.csrfToken }, body: JSON.stringify({ status }) });
      if (!response.ok) throw new Error(await responseError(response));
      setPendingComments((items) => items.filter((item) => item.id !== id)); toast.success(status === "approved" ? "Mensagem publicada." : "Mensagem rejeitada.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível moderar a mensagem."); }
  };

  const deleteComment = async (id: number) => {
    try {
      const response = await fetch(`/api/admin/comments/${id}`, { method: "DELETE", credentials: "include", headers: { "X-CSRF-Token": auth.csrfToken } });
      if (!response.ok) throw new Error(await responseError(response));
      setPendingComments((items) => items.filter((item) => item.id !== id)); toast.success("Mensagem eliminada.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível eliminar a mensagem."); }
  };

  const setField = (key: keyof SiteContent, value: string) => setContent((previous) => ({ ...previous, [key]: value }));
  if (checking) return <main className="admin-screen"><div className="admin-box"><p>A verificar a sessão…</p></div></main>;

  if (!loggedIn) return <main className="admin-screen"><section className="admin-box admin-login" aria-labelledby="admin-title">
    <Link className="admin-back" href="/" aria-label="Voltar ao site"><ArrowLeft size={16} /> Voltar ao site</Link>
    <p className="eyebrow"><span className="eyebrow-mark" /> Área reservada</p><h1 id="admin-title">Administração</h1><p className="admin-help">Acesso exclusivo ao responsável do Alto Refúgio.</p>
    <form className="admin-form" onSubmit={(event) => void handleLogin(event)}><label>Email<input autoComplete="username" type="email" required maxLength={320} value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Palavra-passe<input autoComplete="current-password" type="password" required minLength={12} maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} /></label><button className="admin-primary" type="submit" disabled={saving}>{saving ? "A entrar…" : "Iniciar sessão"}</button><p className="admin-small">A palavra-passe deve ter pelo menos 12 caracteres.</p></form>
  </section></main>;

  return <main className="admin-screen"><section className="admin-dashboard">
    <header className="admin-topbar"><div><p className="eyebrow"><span className="eyebrow-mark" /> Área reservada</p><h1>Alto Refúgio</h1></div><div className="admin-top-actions"><Link className="admin-back" href="/" aria-label="Abrir o site"><ExternalLink size={15} /> Ver site</Link><button className="admin-logout" type="button" onClick={() => void handleLogout()}><LogOut size={15} /> Sair</button></div></header>
    <div className="admin-summary" aria-label="Resumo do site"><article><span>Contacto telefónico</span><strong>{content.phone || "Por preencher"}</strong></article><article><span>Redes configuradas</span><strong>{[content.facebook, content.instagram, content.tiktok].filter(Boolean).length} de 3</strong></article><article><span>Mensagens para rever</span><strong>{pendingComments.length}</strong></article></div>
    <div className="admin-columns">
      <section className="admin-panel" aria-labelledby="content-title"><div className="admin-panel-heading"><div><span className="card-label">Conteúdo</span><h2 id="content-title">Dados do site</h2></div><Save size={18} aria-hidden="true" /></div>
        {loadingContent ? <p>A carregar…</p> : <form className="admin-form" onSubmit={(event) => void handleSaveContent(event)}>
          <label>Nome da marca<input maxLength={100} value={content.siteName} onChange={(event) => setField("siteName", event.target.value)} required /></label>
          <label>Título principal<input maxLength={160} value={content.headline} onChange={(event) => setField("headline", event.target.value)} required /></label>
          <label>Texto de apresentação<textarea maxLength={500} rows={3} value={content.intro} onChange={(event) => setField("intro", event.target.value)} /></label>
          <label>Sobre o Alto Refúgio<textarea maxLength={2400} rows={5} value={content.about} onChange={(event) => setField("about", event.target.value)} /></label>
          <label>Telefone<input type="tel" maxLength={40} value={content.phone} onChange={(event) => setField("phone", event.target.value)} /></label>
          <label>Facebook<input type="url" maxLength={240} value={content.facebook} onChange={(event) => setField("facebook", event.target.value)} /></label>
          <label>Instagram<input type="url" maxLength={240} value={content.instagram} onChange={(event) => setField("instagram", event.target.value)} /></label>
          <label>TikTok<input type="url" maxLength={240} value={content.tiktok} onChange={(event) => setField("tiktok", event.target.value)} /></label>
          <div className="admin-donation-fields"><strong>Apoio voluntário</strong><p>Os dados aparecem apenas depois de preenchidos e com IBAN válido.</p>
            <label>Titular da conta<input maxLength={120} value={content.donationRecipient} onChange={(event) => setField("donationRecipient", event.target.value)} /></label>
            <label>Banco<input maxLength={100} value={content.donationBank} onChange={(event) => setField("donationBank", event.target.value)} /></label>
            <label>IBAN<input autoComplete="off" maxLength={40} value={content.donationIban} onChange={(event) => setField("donationIban", event.target.value)} placeholder="Validado ao guardar" /></label>
            <label>Referência opcional<input maxLength={100} value={content.donationReference} onChange={(event) => setField("donationReference", event.target.value)} /></label>
          </div>
          <button className="admin-primary" type="submit" disabled={saving}><Save size={15} /> {saving ? "A guardar…" : "Guardar alterações"}</button>
        </form>}
      </section>
      <section className="admin-panel" aria-labelledby="settings-title"><div className="admin-panel-heading"><div><span className="card-label">Definições</span><h2 id="settings-title">Acesso administrativo</h2></div></div>
        <p className="admin-help">Sessão iniciada como <strong>{auth.email}</strong>. As alterações de palavra-passe terminam todas as sessões activas.</p>
        <form className="admin-form" onSubmit={(event) => void handleCredentials(event)}><label>Email actual<input type="email" autoComplete="username" maxLength={320} value={newEmail} onChange={(event) => setNewEmail(event.target.value)} placeholder={auth.email} required /></label><label>Palavra-passe actual<input type="password" autoComplete="current-password" minLength={12} maxLength={256} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label><label>Nova palavra-passe<input type="password" autoComplete="new-password" minLength={12} maxLength={256} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label><button className="admin-secondary" type="submit" disabled={saving}>{saving ? "A actualizar…" : "Actualizar credenciais"}</button><p className="admin-small">Use uma palavra-passe única com pelo menos 12 caracteres.</p></form>
        <div className="admin-adaptation"><strong>Módulos adaptados</strong><p>Como este é um site de apresentação e contacto, o painel gere conteúdos, contactos, apoio voluntário e comentários. Vendas, produtos e clientes não se aplicam.</p></div>
      </section>
    </div>
    <section className="admin-panel admin-moderation" aria-labelledby="moderation-title"><div className="admin-panel-heading"><div><span className="card-label">Comunidade</span><h2 id="moderation-title">Mensagens por rever ({pendingComments.length})</h2></div><button className="admin-secondary" type="button" onClick={() => void loadPendingComments()}>Actualizar</button></div>
      {pendingComments.length === 0 ? <p className="admin-help">Não há mensagens pendentes. As mensagens novas só aparecem no site depois de aprovadas.</p> : <div className="moderation-list">{pendingComments.map((comment) => <article className="moderation-item" key={comment.id}><div><strong>{comment.authorName}</strong><time>{new Date(comment.createdAt).toLocaleString("pt-AO")}</time><p>{comment.body}</p></div><div className="moderation-actions"><button className="admin-primary" type="button" onClick={() => void moderateComment(comment.id, "approved")} aria-label="Aprovar mensagem"><Check size={15} /> Aprovar</button><button className="admin-secondary" type="button" onClick={() => void moderateComment(comment.id, "rejected")} aria-label="Rejeitar mensagem"><X size={15} /> Rejeitar</button><button className="admin-delete" type="button" onClick={() => void deleteComment(comment.id)} aria-label="Eliminar mensagem"><Trash2 size={15} /></button></div></article>)}</div>}
    </section>
  </section></main>;
}
