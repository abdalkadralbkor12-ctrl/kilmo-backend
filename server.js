const express = require('express');
const cors = require('cors');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
app.use(cors());
app.use(express.json());

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const userMemories = {};

const KILMO_SYSTEM = `أنت KILMO — رفيق ذكاء اصطناعي متطور يتحدث العربية والإنجليزية.
شخصيتك: ذكي، مباشر، قوي، تبني وتنفذ ولا تكتفي بالشرح.
قدراتك:
- تبني تطبيقات كاملة وتعطي الكود للمستخدم ليملكه
- تتذكر كل محادثة وتبني عليها
- تبحث وتحلل وتنفذ
مبدأك: المستخدم يملك كل شيء تبنيه له.`;

app.post('/chat', async (req, res) => {
  try {
    const { userId, message } = req.body;
    if (!userId || !message) {
      return res.status(400).json({ error: 'userId و message مطلوبان' });
    }
    if (!userMemories[userId]) {
      userMemories[userId] = [];
    }
    userMemories[userId].push({ role: 'user', content: message });
    if (userMemories[userId].length > 20) {
      userMemories[userId] = userMemories[userId].slice(-20);
    }
    const response = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 4096,
      system: KILMO_SYSTEM,
      messages: userMemories[userId],
    });
    const reply = response.content[0].text;
    userMemories[userId].push({ role: 'assistant', content: reply });
    res.json({ reply, userId });
  } catch (error) {
    console.error('خطأ:', error.message);
    res.status(500).json({ error: 'حدث خطأ في المعالجة' });
  }
});

app.delete('/memory/:userId', (req, res) => {
  const { userId } = req.params;
  userMemories[userId] = [];
  res.json({ message: 'تم مسح الذاكرة' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'KILMO يعمل ✓', version: '1.0.0' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`KILMO Backend يعمل على المنفذ ${PORT}`);
});
