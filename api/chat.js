module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const { system, messages } = req.body || {};
  if (!Array.isArray(messages)) return res.status(400).json({ text: "طلب غير صحيح" });

  const MODEL = "gemini-2.5-flash";
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": process.env.GEMINI_API_KEY,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: String(system || "").slice(0, 4000) }] },
          contents: messages.slice(-16).map(m => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: String(m.content) }]
          }))
        })
      }
    );
    const d = await r.json();
    if (d.error) {
      const busy = d.error.code === 429;
      return res.status(200).json({ text: busy ? "⏳ الخدمة مشغولة هسه، جرب بعد دقيقة." : "صار خطأ بالخدمة: " + d.error.message });
    }
    const text = (d.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
    res.status(200).json({ text: text || "صار خطأ، جرب مرة ثانية" });
  } catch (e) {
    res.status(500).json({ text: "تعذر الاتصال بالخادم" });
  }
};
