import assert from "node:assert/strict";

const base = process.env.MANUS_WEBDEV_TEST_BASE_URL;
assert.ok(base, "MANUS_WEBDEV_TEST_BASE_URL must be set by manus-webdev-test --server");
assert.equal(process.env.MANUS_WEBDEV_TEST_ACTIVE, "1", "This test must run inside manus-webdev-test");
const email = process.env.ALTO_ADMIN_EMAIL;
const password = process.env.ALTO_ADMIN_PASSWORD;
assert.ok(email && password, "isolated test admin credentials are required");

async function request(path, options = {}, cookie = "") {
  const headers = new Headers(options.headers ?? {});
  if (cookie) headers.set("Cookie", cookie);
  const response = await fetch(`${base}${path}`, { ...options, headers });
  const body = await response.json().catch(() => null);
  return { response, body };
}

const publicContent = await request("/api/site/content");
assert.equal(publicContent.response.status, 200);
assert.equal(publicContent.body.siteName, "Alto Refúgio");

const anonymous = await request("/api/admin/content");
assert.equal(anonymous.response.status, 401);

const login = await request("/api/admin/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
assert.equal(login.response.status, 200, JSON.stringify(login.body));
const setCookie = login.response.headers.get("set-cookie");
assert.ok(setCookie, "login must set an HttpOnly session cookie");
assert.match(setCookie, /HttpOnly/i);
assert.match(setCookie, /SameSite=None/i);
const cookie = setCookie.split(";")[0];
const csrfToken = login.body.csrfToken;
assert.ok(csrfToken);

const me = await request("/api/admin/me", {}, cookie);
assert.equal(me.response.status, 200);
assert.equal(me.body.admin.email, email);

const missingCsrf = await request("/api/admin/content", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({}),
}, cookie);
assert.equal(missingCsrf.response.status, 403);

const edited = {
  siteName: "Alto Refúgio",
  headline: "Teste isolado de conteúdo",
  intro: "Alteração temporária apenas na base isolada.",
  about: "Conteúdo de teste.",
  phone: "+244 933761017",
  address: "Morada por confirmar",
  facebook: "https://www.facebook.com/altorefugio.ao",
  instagram: "https://www.instagram.com/altorefugio",
  tiktok: "https://www.tiktok.com/@altorefugio",
};
const invalid = await request("/api/admin/content", {
  method: "PUT",
  headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
  body: JSON.stringify({ ...edited, facebook: "javascript:alert(1)" }),
}, cookie);
assert.equal(invalid.response.status, 400);

const saved = await request("/api/admin/content", {
  method: "PUT",
  headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
  body: JSON.stringify(edited),
}, cookie);
assert.equal(saved.response.status, 200, JSON.stringify(saved.body));
assert.equal(saved.body.content.headline, edited.headline);
const readBack = await request("/api/site/content");
assert.equal(readBack.body.headline, edited.headline);

const logout = await request("/api/admin/logout", {
  method: "POST",
  headers: { "X-CSRF-Token": csrfToken },
}, cookie);
assert.equal(logout.response.status, 200);
const afterLogout = await request("/api/admin/me", {}, cookie);
assert.equal(afterLogout.response.status, 401);
console.log("Admin API isolated flow passed: bootstrap, auth, CSRF, validation, CMS read-back, logout.");
