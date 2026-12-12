(() => {
  'use strict';

  const input = document.getElementById('supplementary-text-input');
  const fileInput = document.getElementById('supplementary-text-file');
  const voiceSelect = document.getElementById('supplementary-voice');
  const speedSelect = document.getElementById('supplementary-speed');
  const playButton = document.getElementById('supplementary-speech-play');
  const previewButton = document.getElementById('supplementary-speech-preview');
  const pauseButton = document.getElementById('supplementary-speech-pause');
  const resumeButton = document.getElementById('supplementary-speech-resume');
  const stopButton = document.getElementById('supplementary-speech-stop');
  const clearButton = document.getElementById('supplementary-text-clear');
  const progress = document.getElementById('supplementary-speech-progress');
  const progressFill = document.getElementById('supplementary-speech-progress-fill');
  const status = document.getElementById('supplementary-speech-status');

  if (!input || !playButton || !status) return;

  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  // Speech controls report their own live status and progress; avoid a network-style spinner persisting during long playback.
  [playButton, previewButton, pauseButton, resumeButton, stopButton].forEach(button => { if (button) button.dataset.noActionFeedback = 'true'; });
  const MAX_FILE_BYTES = 2 * 1024 * 1024;
  const MAX_TEXT_CHARS = 200000;
  const CHUNK_LIMIT = 1800;
  let voices = [];
  let chunks = [];
  let currentChunk = 0;
  let currentToken = 0;
  let isSpeaking = false;
  let isPaused = false;
  let activeUtterance = null;

  const sayStatus = (message) => { status.textContent = message; };

  function setProgress(value, label) {
    const percent = Math.max(0, Math.min(100, Math.round(value)));
    if (progress) {
      progress.setAttribute('aria-valuenow', String(percent));
      progress.setAttribute('aria-valuetext', label || `${percent}% complete`);
    }
    if (progressFill) progressFill.style.width = `${percent}%`;
  }

  function updateButtons() {
    const hasText = Boolean(input.value.trim());
    playButton.disabled = !supported || !hasText || isSpeaking || isPaused;
    if (previewButton) previewButton.disabled = !supported || isSpeaking || isPaused;
    if (pauseButton) pauseButton.disabled = !supported || !isSpeaking || isPaused;
    if (resumeButton) resumeButton.disabled = !supported || !isPaused;
    if (stopButton) stopButton.disabled = !supported || (!isSpeaking && !isPaused);
    if (clearButton) clearButton.disabled = !input.value && (!fileInput || !fileInput.value) && !isSpeaking && !isPaused;
  }

  function refreshVoices() {
    if (!supported || !voiceSelect) return;
    const selected = voiceSelect.value;
    voices = window.speechSynthesis.getVoices() || [];
    voiceSelect.replaceChildren();
    const automatic = document.createElement('option');
    automatic.value = '';
    automatic.textContent = 'Device default voice';
    voiceSelect.appendChild(automatic);
    voices.forEach((voice, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = `${voice.name}${voice.lang ? ` (${voice.lang})` : ''}${voice.default ? ' — default' : ''}`;
      voiceSelect.appendChild(option);
    });
    if (selected && Number(selected) < voices.length) voiceSelect.value = selected;
  }

  function selectedVoice() {
    if (!voiceSelect || voiceSelect.value === '') return null;
    return voices[Number(voiceSelect.value)] || null;
  }

  function splitIntoChunks(text) {
    const words = text.trim().split(/\s+/u);
    const result = [];
    let buffer = '';
    for (const word of words) {
      const candidate = buffer ? `${buffer} ${word}` : word;
      if (candidate.length > CHUNK_LIMIT && buffer) {
        result.push(buffer);
        buffer = word;
      } else {
        buffer = candidate;
      }
    }
    if (buffer) result.push(buffer);
    return result;
  }

  function finish(token, message) {
    if (token !== currentToken) return;
    isSpeaking = false;
    isPaused = false;
    activeUtterance = null;
    chunks = [];
    currentChunk = 0;
    updateButtons();
    if (message) sayStatus(message);
  }

  function speakChunk(token) {
    if (token !== currentToken || !isSpeaking || isPaused) return;
    if (currentChunk >= chunks.length) {
      setProgress(100, 'Finished reading');
      finish(token, 'Finished reading the supplied study text.');
      return;
    }

    const chunkIndex = currentChunk;
    const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex]);
    activeUtterance = utterance;
    const voice = selectedVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = speedSelect ? Number(speedSelect.value || 1) : 1;
    utterance.onstart = () => {
      if (token !== currentToken) return;
      const pct = (chunkIndex / Math.max(chunks.length, 1)) * 100;
      setProgress(pct, `Reading section ${chunkIndex + 1} of ${chunks.length}`);
      sayStatus(`Reading section ${chunkIndex + 1} of ${chunks.length}…`);
    };
    utterance.onboundary = (event) => {
      if (token !== currentToken || !chunks.length) return;
      const within = chunks[chunkIndex].length ? (event.charIndex / chunks[chunkIndex].length) : 0;
      const pct = ((chunkIndex + Math.max(0, Math.min(1, within))) / chunks.length) * 100;
      setProgress(pct, `Reading section ${chunkIndex + 1} of ${chunks.length}`);
    };
    utterance.onend = () => {
      if (token !== currentToken) return;
      currentChunk += 1;
      const pct = (currentChunk / Math.max(chunks.length, 1)) * 100;
      setProgress(pct, `Read ${currentChunk} of ${chunks.length} sections`);
      if (currentChunk >= chunks.length) {
        setProgress(100, 'Finished reading');
        finish(token, 'Finished reading the supplied study text.');
      } else {
        speakChunk(token);
      }
    };
    utterance.onerror = (event) => {
      if (token !== currentToken || event.error === 'canceled' || event.error === 'interrupted') return;
      finish(token, 'Speech playback stopped unexpectedly. Check your device speech settings and try again.');
    };
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeech(message = 'Speech playback stopped.') {
    currentToken += 1;
    if (supported) window.speechSynthesis.cancel();
    isSpeaking = false;
    isPaused = false;
    activeUtterance = null;
    chunks = [];
    currentChunk = 0;
    updateButtons();
    if (message) sayStatus(message);
    setProgress(0, 'Not started');
  }

  function startSpeech(text, label) {
    const trimmed = text.trim();
    if (!trimmed) {
      sayStatus('Enter or load study text before starting speech playback.');
      updateButtons();
      return;
    }
    if (trimmed.length > MAX_TEXT_CHARS) {
      sayStatus(`The text is longer than the ${MAX_TEXT_CHARS.toLocaleString()} character limit. Shorten it before playback.`);
      return;
    }
    stopSpeech('Preparing speech…');
    chunks = splitIntoChunks(trimmed);
    currentChunk = 0;
    currentToken += 1;
    const token = currentToken;
    isSpeaking = true;
    isPaused = false;
    setProgress(0, 'Starting');
    sayStatus(`Preparing ${label || 'study text'} for speech (${chunks.length} section${chunks.length === 1 ? '' : 's'}).`);
    updateButtons();
    speakChunk(token);
  }

  function loadFile(file) {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      sayStatus('That file is larger than 2 MB. Choose a smaller plain-text file.');
      fileInput.value = '';
      return;
    }
    if (file.type && file.type !== 'text/plain' && !/\.txt$/i.test(file.name)) {
      sayStatus('Please choose a plain-text .txt file.');
      fileInput.value = '';
      return;
    }
    const reader = new FileReader();
    sayStatus(`Loading ${file.name} from this device…`);
    updateButtons();
    reader.onload = () => {
      const contents = String(reader.result || '');
      if (contents.length > MAX_TEXT_CHARS) {
        sayStatus(`The selected text exceeds the ${MAX_TEXT_CHARS.toLocaleString()} character limit.`);
        return;
      }
      stopSpeech('Local text file loaded.');
      input.value = contents;
      sayStatus(`Loaded ${file.name}. The file remains on this device and was not uploaded.`);
      updateButtons();
    };
    reader.onerror = () => {
      sayStatus('The file could not be read. Try selecting it again.');
      updateButtons();
    };
    reader.readAsText(file);
  }

  if (!supported) {
    [playButton, previewButton, pauseButton, resumeButton, stopButton].forEach((button) => {
      if (button) button.disabled = true;
    });
    sayStatus('Speech synthesis is not supported in this browser. You can still paste text here or load a .txt file to read it on screen.');
  } else {
    refreshVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    // Some mobile browsers populate voices shortly after page initialisation.
    window.setTimeout(refreshVoices, 500);
    if (playButton) playButton.addEventListener('click', () => startSpeech(input.value, 'study text'));
    if (previewButton) previewButton.addEventListener('click', () => startSpeech('This is a short preview of the selected reading voice. You can change the voice and speed before reading your study text.', 'voice preview'));
    if (pauseButton) pauseButton.addEventListener('click', () => {
      if (!isSpeaking || isPaused) return;
      window.speechSynthesis.pause();
      isSpeaking = false;
      isPaused = true;
      sayStatus('Speech paused. Select Resume to continue.');
      updateButtons();
    });
    if (resumeButton) resumeButton.addEventListener('click', () => {
      if (!isPaused) return;
      window.speechSynthesis.resume();
      isSpeaking = true;
      isPaused = false;
      sayStatus('Speech resumed.');
      updateButtons();
    });
    if (stopButton) stopButton.addEventListener('click', () => stopSpeech());
  }

  if (fileInput) fileInput.addEventListener('change', () => loadFile(fileInput.files && fileInput.files[0]));
  input.addEventListener('input', updateButtons);
  if (clearButton) clearButton.addEventListener('click', () => {
    stopSpeech('Text cleared.');
    input.value = '';
    if (fileInput) fileInput.value = '';
    updateButtons();
    sayStatus('Text cleared. Nothing has been uploaded or stored.');
  });
  window.addEventListener('pagehide', () => {
    if (supported) window.speechSynthesis.cancel();
  });

  updateButtons();
})();
