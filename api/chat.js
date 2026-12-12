module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const { system, messages } = req.body || {};
  if (!Array.isArray(messages)) return res.status(400).json({ text: "طلب غير صحيح" });
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 1500,
        system: String(system || "").slice(0, 4000),
        messages: messages.slice(-16)
      })
    });
    const d = await r.json();
    res.status(200).json({ text: d.content?.[0]?.text || "صار خطأ، جرب مرة ثانية" });
  } catch (e) {
    res.status(500).json({ text: "تعذر الاتصال بالخادم" });
  }
};
