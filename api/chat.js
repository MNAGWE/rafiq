mconst json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));
  const { system, messages } = body;
  if (!Array.isArray(messages)) return json({ text: "طلب غير صحيح" }, 400);

  const MODEL = "gemini-3.5-flash-lite";
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent",
      {
        method: "POST",
        headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: String(system || "").slice(0, 4000) }] },
          contents: messages.slice(-16).map(m => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [
              { text: String(m.content) },
              ...(Array.isArray(m.files) ? m.files.slice(0, 4).map(f => ({ inlineData: { mimeType: String(f.mime), data: String(f.data) } })) : [])
            ]
          }))
        })
      }
    );
    const d = await r.json();
    if (d.error) {
      return json({ text: d.error.code === 429 ? "⏳ الخدمة مشغولة هسه، جرب بعد دقيقة." : "صار خطأ بالخدمة: " + d.error.message });
    }
    const text = (d.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
    return json({ text: text || "صار خطأ، جرب مرة ثانية" });
  } catch (e) {
    return json({ text: "تعذر الاتصال بالخادم" }, 500);
  }
}
