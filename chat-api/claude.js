// Eine Anfrage an die KI (Anthropic) für Web-Chat, „What's wrong?“ und die Bildprüfung: eine Stelle für Adresse, Zeitgrenze, Fehler.
//   const cost = { paid: false }, d = await claude(env, { model, max_tokens, messages, … }, { cost, wait: 90e3 });
// cost.paid wird true, sobald eine Antwort berechnet ist. Das gilt auch, wenn die Zeitgrenze abläuft: berechnet wird sie dann trotzdem.
export async function claude(env, params, { cost = {}, wait = 90e3 } = {}) {
  const b = env.ANTHROPIC_API_BASE;   // nur für lokale Tests
  const base = b && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(b) ? b : "https://api.anthropic.com", signal = AbortSignal.timeout(wait);
  try {
    const r = await fetch(base + "/v1/messages", {
      method: "POST", signal,
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      // ein gekürzter Text kann mitten in einem Emoji enden, das nähme die KI nicht an
      body: JSON.stringify(params, (k, v) => typeof v === "string" ? v.toWellFormed() : v)
    });
    if (!r.ok) throw new Error(`Anthropic ${r.status}: ${(await r.text()).slice(0, 300)}`);
    cost.paid = true;
    return await r.json();
  } catch (e) {
    if (signal.aborted) cost.paid = true;
    throw e;
  }
}
