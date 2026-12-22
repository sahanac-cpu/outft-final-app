// Style DNA analysis. Called by the app with the user's JWT (verify_jwt = true).
// Needs the ANTHROPIC_API_KEY edge secret. Returns {aesthetics, tags, insight}.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const MODEL = Deno.env.get("ANTHROPIC_MODEL") ?? "claude-sonnet-5-6";
const SYSTEM = `You are outft.'s style DNA engine. Analyze outfit photos and return ONLY a JSON object with no markdown, no preamble, just raw JSON:
{"aesthetics":[{"label":"...","pct":0}],"tags":["..."],"insight":"..."}
- aesthetics: top 4 aesthetic categories summing to 100. Labels from: Quiet luxury, Old money, Scandi, Coastal, Eclectic, Minimalist, Athleisure, Bold, Vintage, Classic, Streetwear, Utility
- tags: 4-6 concise style descriptors (e.g. "neutral palette", "wide leg", "structured")
- insight: one sentence, max 16 words, about the dominant aesthetic quality
If the image is not an outfit/person wearing clothes, still return the JSON with your best reading of any clothing visible.`;
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "analysis_not_configured" }, 503);
  let body: { imageBase64?: string; mediaType?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const { imageBase64, mediaType = "image/jpeg" } = body;
  if (!imageBase64 || typeof imageBase64 !== "string") return json({ error: "imageBase64 required" }, 400);
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mediaType)) return json({ error: "unsupported_type" }, 400);
  if (imageBase64.length > 7_000_000) return json({ error: "image_too_large" }, 413);
  const models = [MODEL, "claude-sonnet-4-6"];
  let r!: Response;
  for (const model of models) {
    r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model, max_tokens: 600, system: SYSTEM,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
          { type: "text", text: "Analyze the style DNA of this outfit." }] }],
      }),
    });
    if (r.status !== 404) break;
  }
  if (!r.ok) {
    const t = await r.text(); console.error("anthropic", r.status, t);
    return json({ error: /credit balance/i.test(t) ? "analysis_billing" : "analysis_failed" }, 502);
  }
  const m = await r.json();
  const raw: string = m.content?.[0]?.text ?? "";
  const match = raw.match(/\{[\s\S]*\}/);
  try {
    const out = JSON.parse(match![0]);
    if (!Array.isArray(out.aesthetics) || !Array.isArray(out.tags) || typeof out.insight !== "string") throw new Error("shape");
    return json(out);
  } catch { return json({ error: "analysis_incomplete" }, 502); }
});
