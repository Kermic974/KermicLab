export async function retargetPreprod(input, accountSubdomain) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(accountSubdomain || "")) {
    throw new Error("Sous-domaine workers.dev du compte requis");
  }
  const oldHost = "kermiclab-lia-recette." + accountSubdomain + ".workers.dev";
  const newHost = "kermiclab-preprod." + accountSubdomain + ".workers.dev";
  let code = typeof input === "string" ? input : new TextDecoder("utf-8", { fatal: true }).decode(input);
  if (code.startsWith("--")) {
    const boundary = code.slice(0, code.indexOf("\r\n"));
    const split = code.indexOf("\r\n\r\n");
    const end = code.lastIndexOf("\r\n" + boundary + "--");
    const header = code.slice(boundary.length, split);
    if (split < 0 || end <= split || code.indexOf("\r\n" + boundary, split) !== end ||
        !header.includes('filename="recette.mjs"') ||
        !/content-type: application\/javascript\+module/i.test(header)) {
      throw new Error("Export multipart attendu : un seul module recette.mjs");
    }
    code = code.slice(split + 4, end);
  }
  if (!code.includes('var V8="' + oldHost + '"') || code.includes(newHost) ||
      !code.includes("t.access.getIdentity()") || !code.includes("Accès Cloudflare requis pour la recette Lia.")) {
    throw new Error("Version de préproduction incidente non reconnue");
  }
  const start = code.indexOf("var K2={") + "var K2={".length;
  const end = code.indexOf("},Y2={", start);
  if (start < "var K2={".length || end < start) throw new Error("Carte des ressources absente");
  const carte = code.slice(start, end);
  const entree = /"(\/[^"\s]{1,200})":\["([^"]{1,80})","([A-Za-z0-9+/=]{20,})"\]/g;
  const stream = async (data, cls) => new Uint8Array(await new Response(
    new Blob([data]).stream().pipeThrough(new cls("gzip"))
  ).arrayBuffer());
  const toB64 = (bytes) => {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x4000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x4000));
    return btoa(binary);
  };
  const renders = [];
  let resourceHits = 0;
  let previous = 0;
  for (const e of carte.matchAll(entree)) {
    if (carte.slice(previous, e.index) !== (renders.length ? "," : "")) throw new Error("Structure de ressource inattendue");
    previous = e.index + e[0].length;
    const data = await stream(Uint8Array.from(atob(e[3]), c => c.charCodeAt(0)), DecompressionStream);
    // Inspect binary resources without changing them. Replace only valid UTF-8 resources.
    let original = e[0];
    if (new TextDecoder().decode(data).includes(oldHost)) {
      const t = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data);
      resourceHits += t.split(oldHost).length - 1;
      const zipped = await stream(new TextEncoder().encode(t.replaceAll(oldHost, newHost)), CompressionStream);
      original = original.replace(e[3], toB64(zipped));
    }
    renders.push(original);
  }
  if (!renders.length || previous !== carte.length) throw new Error("Carte de ressources incomplète");
  const left = code.slice(0, start);
  const right = code.slice(end);
  const codeHits = (left + right).split(oldHost).length - 1;
  const module = left.replaceAll(oldHost, newHost) + renders.join(",") + right.replaceAll(oldHost, newHost);
  return { module, codeHits, resourceHits, resources: renders.length };
}
