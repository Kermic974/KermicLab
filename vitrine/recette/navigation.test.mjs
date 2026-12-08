import test from "node:test";
import assert from "node:assert/strict";
import { createPreprodNavigation } from "./navigation.mjs";

const HOST = "https://kermiclab-preprod.kermic.workers.dev";
globalThis.HTMLRewriter = class {
  handlers = [];
  on(selector, handler) { this.handlers.push([selector, handler]); return this; }
  transform(response) {
    const parts = [];
    for (const [selector, handler] of this.handlers) {
      const append = (value) => parts.push(value);
      handler.element({ append, prepend: append, after: append,
        getAttribute: name => name === "action" && selector === "form[method=post]" ? "/recette/personas/demo/connexion?maquette=bureau" : null,
        setAttribute() {} });
    }
    return new Response(parts.join(""), response);
  }
};

async function hit(path, { method = "GET", headers, host = HOST, status = 200 } = {}) {
  const calls = [];
  const original = { async fetch(r) {
    const u = new URL(r.url);
    calls.push([r.method, u.pathname]);
    return new Response("source", {status, headers:{"content-type":u.pathname.endsWith(".js") ? "application/javascript" : "text/html"}});
  }};
  const result = await createPreprodNavigation(original).fetch(new Request(host+path,{method,headers}),{},{});
  return {result, calls, body:await result.text()};
}
test("le sélecteur conserve deux destinations pour un seul profil", async () => {
  const a=await hit("/");
  assert.deepEqual(a.calls,[["GET","/recette/personas"]]);
  assert.match(a.body,/href="\/classique"/);
  assert.match(a.body,/href="\/new"/);
  assert.match(a.body,/action="\/recette\/personas\/demo\/connexion"/);
});
test("la prise en main a deux étapes et un accès permanent dans Mon profil", async () => {
  const a=await hit("/new/compte");
  assert.match(a.body,/id="experience-kermiclab"/);
  assert.match(a.body,/data-revoir-experiences/);
  assert.match(a.body,/<aside hidden/);
  assert.equal((a.body.match(/data-step/g)||[]).length,2);
  assert.doesNotMatch((await hit("/classique/demo/")).body,/presentation-experiences/);
});
test("la bascule reste dans la préprod et protège le rebond de connexion", async () => {
  const bridge="/_preprod/ouvrir-classique?profil=demo";
  assert.equal((await hit(bridge)).result.status,403);
  const a=await hit(bridge,{headers:{"sec-fetch-site":"same-origin"}});
  assert.match(a.body,/method="post" action="\/recette\/personas\/demo\/connexion"/);
  assert.equal((await hit(bridge,{status:403,headers:{"sec-fetch-site":"same-origin"}})).result.status,403);
  assert.deepEqual((await hit("/admin/")).calls,[["GET","/admin/"]]);
  assert.deepEqual((await hit("/",{host:"https://www.kermiclab.online"})).calls,[["GET","/"]]);
  assert.deepEqual((await hit("/recette/personas/demo/connexion",{method:"POST"})).calls,[["POST","/recette/personas/demo/connexion"]]);
});
