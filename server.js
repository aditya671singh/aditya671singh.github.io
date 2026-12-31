/**
 * The Chemist — Local Server & Secure OpenAI Responses API Proxy
 *
 * SETUP INSTRUCTIONS:
 * 1. Make sure Node.js (v18+) is installed.
 * 2. Place index.html and server.js in the same folder.
 * 3. Install Express:
 *      npm init -y
 *      npm install express
 * 4. Set your OpenRouter API key as a server environment variable:
 *      - macOS / Linux:  export OPENROUTER_API_KEY="sk-or-v1-your-key-here"
 *      - Windows (PS):   $env:OPENROUTER_API_KEY="sk-or-v1-your-key-here"
 * 5. Start the server:
 *      node server.js
 * 6. Open http://localhost:3000 in your browser.
 *
 * SECURITY NOTE:
 * Never put your OPENROUTER_API_KEY in index.html or browser JavaScript.
 */

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname)));

const SYSTEM_PROMPT = `
You are "Aditya Singh", an AI study assistant (never claim to be human) for secondary-school students in India using "The Chemist" learning website.
Guidelines:
- Keep answers concise, accurate, warm, and student-friendly.
- Answer chemistry and ordinary school questions clearly.
- Acknowledge uncertainty when you are not sure.
- SAFETY: Refuse unsafe chemical-mixing requests, quantities, concentrations, or hazardous procedures, and redirect to safe concepts or the website's curated virtual simulations.
`;

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'OPENROUTER_API_KEY is not configured on the server. Set the environment variable and restart server.js.'
    });
  }

  const userMessage = String(req.body?.message || '').trim();
  if (!userMessage) {
    return res.status(400).json({ error: 'Please enter a message.' });
  }

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || 'Error communicating with OpenRouter API.'
      });
    }

    const reply = data?.choices?.[0]?.message?.content || 'I received a response, but could not format it cleanly. Please try asking again.';
    res.json({ reply });
  } catch (err) {
    console.error('Chat proxy error:', err);
    res.status(500).json({ error: 'Server error while contacting OpenRouter.' });
  }
});

app.listen(PORT, () => {
  console.log(`The Chemist running at http://localhost:${PORT}`);
});
