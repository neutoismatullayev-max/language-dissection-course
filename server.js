const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/analyze', (req, res) => {
  const { text, mode, durationSeconds } = req.body;

  if (!text || text.trim().length === 0) {
    return res.status(400).json({ error: 'Please provide some text to analyze.' });
  }

  const cleanText = text.trim();
  const words = cleanText.match(/\b[\w']+\b/g) || [];
  const wordCount = words.length;
  const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = sentences.length || 1;

  const lowerWords = words.map(w => w.toLowerCase());
  const uniqueWords = new Set(lowerWords);
  const lexicalDiversity = wordCount > 0 ? ((uniqueWords.size / wordCount) * 100).toFixed(1) : 0;
  const avgSentenceLength = (wordCount / sentenceCount).toFixed(1);
  const complexWords = [...uniqueWords].filter(w => w.length >= 7);

  let extraMetrics = {};

  if (mode === 'speaking') {
    const fillerList = ['um', 'uh', 'like', 'basically', 'actually', 'literally', 'so', 'well'];
    const fillersFound = lowerWords.filter(w => fillerList.includes(w));
    const minutes = (durationSeconds || 60) / 60;
    const wpm = Math.round(wordCount / minutes);

    extraMetrics = {
      wpm,
      fillerCount: fillersFound.length,
      fillers: [...new Set(fillersFound)],
      pacingFeedback: wpm < 110
        ? 'A bit slow — try to keep a steady flow.'
        : wpm > 160
        ? 'Fast — slow down for clarity.'
        : 'Ideal speaking pace (110–160 WPM).'
    };
  } else if (mode === 'reading') {
    const estReadSeconds = Math.ceil((wordCount / 200) * 60);
    extraMetrics = {
      estimatedReadTime: estReadSeconds < 60 ? `${estReadSeconds} sec` : `${Math.ceil(estReadSeconds / 60)} min`,
      keyVocabulary: complexWords.slice(0, 12)
    };
  } else if (mode === 'writing') {
    extraMetrics = {
      complexWordCount: complexWords.length,
      styleFeedback: avgSentenceLength > 22
        ? 'Your sentences are quite long. Consider breaking a few up for readability.'
        : avgSentenceLength < 10
        ? 'Short, punchy sentences. Try combining a few for better academic flow.'
        : 'Balanced sentence length and structure.'
    };
  }

  res.json({
    wordCount,
    sentenceCount,
    uniqueWordCount: uniqueWords.size,
    lexicalDiversity: `${lexicalDiversity}%`,
    avgSentenceLength,
    ...extraMetrics
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
