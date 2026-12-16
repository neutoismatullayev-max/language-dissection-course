let currentMode = 'writing';
let isRecording = false;
let recognition = null;
let timerInterval = null;
let secondsElapsed = 0;

const tabs = document.querySelectorAll('.tab-btn');
const textInput = document.getElementById('text-input');
const speakingControls = document.getElementById('speaking-controls');
const recordBtn = document.getElementById('record-btn');
const timerDisplay = document.getElementById('timer');
const resultsDiv = document.getElementById('results');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentMode = tab.dataset.mode;
    resultsDiv.classList.add('hidden');

    if (currentMode === 'speaking') {
      speakingControls.classList.remove('hidden');
      textInput.placeholder = 'Click "Start Recording" to speak, or paste a speech transcript here...';
    } else if (currentMode === 'reading') {
      speakingControls.classList.add('hidden');
      textInput.placeholder = 'Paste an article, textbook passage, or reading text here...';
    } else {
      speakingControls.classList.add('hidden');
      textInput.placeholder = 'Paste your essay or paragraph here to analyze...';
    }
  });
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    textInput.value = transcript;
  };
}

recordBtn.addEventListener('click', () => {
  if (!recognition) {
    alert('Speech recognition is not supported in this browser. Try Chromium/Chrome, or paste your transcript manually.');
    return;
  }

  if (!isRecording) {
    textInput.value = '';
    secondsElapsed = 0;
    timerDisplay.textContent = '00:00';
    recognition.start();
    isRecording = true;
    recordBtn.textContent = 'Stop Recording';
    recordBtn.classList.add('recording');

    timerInterval = setInterval(() => {
      secondsElapsed++;
      const mins = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
      const secs = String(secondsElapsed % 60).padStart(2, '0');
      timerDisplay.textContent = `${mins}:${secs}`;
    }, 1000);
  } else {
    recognition.stop();
    isRecording = false;
    recordBtn.textContent = 'Start Recording';
    recordBtn.classList.remove('recording');
    clearInterval(timerInterval);
  }
});

document.getElementById('analyze-btn').addEventListener('click', async () => {
  const text = textInput.value.trim();
  if (!text) return alert('Enter or record some text first!');

  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      mode: currentMode,
      durationSeconds: secondsElapsed || 60
    })
  });

  const data = await res.json();
  renderResults(data);
});

document.getElementById('clear-btn').addEventListener('click', () => {
  textInput.value = '';
  resultsDiv.classList.add('hidden');
});

function renderResults(data) {
  resultsDiv.classList.remove('hidden');

  let modeSpecificHTML = '';
  if (currentMode === 'speaking') {
    modeSpecificHTML = `
      <div class="card"><span>Speaking Pace</span><strong>${data.wpm} WPM</strong></div>
      <div class="card"><span>Filler Words</span><strong>${data.fillerCount}</strong></div>
    </div>
    <div class="feedback">
      <strong>Pacing Feedback:</strong> ${data.pacingFeedback}<br/>
      <strong>Detected Fillers:</strong> ${data.fillers.length ? data.fillers.join(', ') : 'None detected!'}
    </div>`;
  } else if (currentMode === 'reading') {
    modeSpecificHTML = `
      <div class="card"><span>Est. Read Time</span><strong>${data.estimatedReadTime}</strong></div>
    </div>
    <div class="feedback">
      <strong>Key Vocabulary (7+ letters):</strong> ${data.keyVocabulary.length ? data.keyVocabulary.join(', ') : 'None found'}
    </div>`;
  } else {
    modeSpecificHTML = `
      <div class="card"><span>Complex Words</span><strong>${data.complexWordCount}</strong></div>
    </div>
    <div class="feedback">
      <strong>Structure Feedback:</strong> ${data.styleFeedback}
    </div>`;
  }

  resultsDiv.innerHTML = `
    <div class="grid">
      <div class="card"><span>Total Words</span><strong>${data.wordCount}</strong></div>
      <div class="card"><span>Sentences</span><strong>${data.sentenceCount}</strong></div>
      <div class="card"><span>Lexical Diversity</span><strong>${data.lexicalDiversity}</strong></div>
      <div class="card"><span>Avg Sentence Len</span><strong>${data.avgSentenceLength}</strong></div>
      ${modeSpecificHTML}
  `;
}
