require('dotenv').config();
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

if (!OPENAI_API_KEY) {
  console.error('OPENAI_API_KEY가 .env에 설정되어 있지 않습니다.');
  process.exit(1);
}

app.use(express.json());
app.use(express.static('public'));

function isValidHistory(messages) {
  return (
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.every(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string'
    )
  );
}

app.post('/api/chat', async (req, res) => {
  const messages = req.body?.messages;
  if (!isValidHistory(messages)) {
    return res.status(400).json({ error: 'messages 배열이 필요합니다.' });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('OpenAI API 오류:', errText);
      return res.status(502).json({ error: 'OpenAI API 호출에 실패했습니다.' });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content ?? '(응답 없음)';
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
});

app.listen(PORT, () => {
  console.log(`서버 실행 중: http://localhost:${PORT}`);
});
