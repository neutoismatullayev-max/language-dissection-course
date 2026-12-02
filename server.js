const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'language-dissection-course' });
});

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY in environment variables.');
  }

  const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  let lastError = null;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.5,
          responseMimeType: 'application/json',
        },
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return JSON.parse(rawText);
    }

    lastError = new Error(
      data?.error?.message || `Gemini HTTP ${response.status} on ${model}`
    );
  }

  throw lastError;
}

app.post('/api/dissect', async (req, res) => {
  try {
    const { text = '', mode = 'Writing' } = req.body || {};
    const cleaned = String(text).trim();
    if (!cleaned) {
      return res.status(400).json({ error: 'Please provide text or a transcript to dissect.' });
    }

    const prompt = `
You are a sharp, dramatic senior editor and linguistic anatomist in the style of an authoritative encyclopedia & rhetoric studio.
Analyze the learner's ${mode} sample below.

Return strictly valid JSON matching this schema:
{
  "headlineVerdict": "A punchy 6-10 word dramatic editorial verdict",
  "registerAndTone": "Assessment of formality, cadence, and rhetorical force",
  "syntaxAndStructure": "Analysis of clause variety, sentence rhythm, and cohesion",
  "lexicalNotes": ["2 to 4 concise notes on word choice, collocations, or phrasing to sharpen"],
  "elevatedRewrite": "A polished, vivid, natural rewrite preserving the learner's exact meaning",
  "spokenCritique": "A dramatic 2-3 sentence spoken coaching takeaway suitable for voice narration"
}

Learner (${mode}) sample:
"""
${cleaned}
"""
`;

    const analysis = await callGemini(prompt);
    return res.json({ analysis });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to dissect text.' });
  }
});

app.post('/api/speak', async (req, res) => {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Missing ELEVENLABS_API_KEY in environment variables.' });
    }

    const { text = '', voiceId } = req.body || {};
    const narration = String(text).trim().slice(0, 1200);
    if (!narration) {
      return res.status(400).json({ error: 'No text provided for voice synthesis.' });
    }

    const selectedVoice = voiceId || process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb';
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(selectedVoice)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: narration,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.8,
            style: 0.35,
            use_speaker_boost: true,
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        error: `ElevenLabs error (${response.status}): ${errText || 'Synthesis failed'}`,
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', audioBuffer.length);
    return res.send(audioBuffer);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Voice synthesis failed.' });
  }
});

app.listen(PORT, () => {
  console.log(`Language Dissection Course running on port ${PORT}`);
});
