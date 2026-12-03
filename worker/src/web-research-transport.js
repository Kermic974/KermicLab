// Décode uniquement un flux JSON borné, sans faire confiance à Content-Length.
export async function lireJsonWeb(message, limite) {
  if (!/^application\/json(?:\s*;|$)/i.test(message.headers.get("content-type") ?? "")) {
    await message.body?.cancel();
    return null;
  }
  const flux = message.body?.getReader();
  if (!flux) return null;
  const decodeur = new TextDecoder("utf-8", { fatal: true });
  let octets = 0;
  let texte = "";
  try {
    for (;;) {
      const { value, done } = await flux.read();
      if (done) return JSON.parse(texte + decodeur.decode());
      octets += value.byteLength;
      if (octets > limite) return null;
      texte += decodeur.decode(value, { stream: true });
    }
  } finally {
    await flux.cancel();
  }
}
