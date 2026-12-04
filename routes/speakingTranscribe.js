const express = require('express');
const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const SUPPORTED_LANGS = new Set(['en', 'de', 'ru', 'uz']);
const FILLER_REGEX = /\b(um+|uh+|er+|ah+|hmm+|mm+|mhmm|mm-mm|uh-uh|uh-huh|nuh-uh)\b/gi;

function createSpeakingTranscribeRouter() {
  const router = express.Router();

  router.post('/api/speaking/transcribe', upload.single('audio'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No audio recording uploaded.' });
      }
      if (!process.env.DEEPGRAM_API_KEY) {
        return res.status(500).json({ error: 'DEEPGRAM_API_KEY is not configured on the server.' });
      }

      const rawLang = String(req.body?.language || 'en').toLowerCase();
      const lang = SUPPORTED_LANGS.has(rawLang) ? rawLang : 'en';

      const params = new URLSearchParams({
        model: 'nova-3',
        language: lang,
        smart_format: 'true',
        filler_words: 'true',
      });

      const dgRes = await fetch(`https://api.deepgram.com/v1/listen?${params.toString()}`, {
        method: 'POST',
        headers: {
          Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`,
          'Content-Type': req.file.mimetype || 'audio/webm',
        },
        body: req.file.buffer,
      });

      if (!dgRes.ok) {
        const errText = await dgRes.text();
        return res.status(dgRes.status).json({ error: `Transcription failed: ${errText}` });
      }

      const data = await dgRes.json();
      const alt = data?.results?.channels?.[0]?.alternatives?.[0] || {};
      const verbatimTranscript = String(alt.transcript || '').trim();
      const fillerMatches = verbatimTranscript.match(FILLER_REGEX) || [];
      const cleanTranscript = verbatimTranscript
        .replace(FILLER_REGEX, '')
        .replace(/\s{2,}/g, ' ')
        .trim();

      return res.json({
        language: lang,
        verbatimTranscript,
        cleanTranscript,
        fillerCount: fillerMatches.length,
        fillers: fillerMatches.map((f) => f.toLowerCase()),
      });
    } catch (err) {
      console.error('Recording transcription error:', err);
      return res.status(500).json({ error: 'Could not transcribe recorded audio.' });
    }
  });

  return router;
}

module.exports = { createSpeakingTranscribeRouter };
