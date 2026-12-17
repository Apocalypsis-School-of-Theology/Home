/* ==========================================================================
   speech-reader.js — text-to-speech controls (browser's built-in voices)
   Used by the dynamic lesson reader ("Listen to this lesson").
   Supports: play, pause, resume, stop, voice selection, speed selection, progress.
   Defaults to British English (en-GB) when using the recommended voice.
   Speech segments are queued before playback starts to avoid gaps between them.
   ========================================================================== */
(function () {
  "use strict";

  function splitForSpeech(text, maxLength) {
    // Long utterances are cut off by some mobile browsers, so read in short sentence groups.
    var sentences = text.replace(/\r/g, " ").split(/(?<=[.!?])\s+|\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var parts = [], current = "";
    sentences.forEach(function (sentence) {
      if (sentence.length > maxLength) {
        if (current) { parts.push(current); current = ""; }
        var remaining = sentence;
        while (remaining.length > maxLength) {
          var cut = remaining.lastIndexOf(" ", maxLength);
          if (cut < Math.floor(maxLength * 0.55)) cut = maxLength;
          parts.push(remaining.slice(0, cut).trim());
          remaining = remaining.slice(cut).trim();
        }
        if (remaining) parts.push(remaining);
      } else if (!current) {
        current = sentence;
      } else if ((current + " " + sentence).length <= maxLength) {
        current += " " + sentence;
      } else {
        parts.push(current); current = sentence;
      }
    });
    if (current) parts.push(current);
    return parts;
  }

  // Preserve the existing voice preferences while prioritising British English.
  function voiceScore(voice) {
    var name = ((voice.name || "") + " " + (voice.voiceURI || "")).toLowerCase();
    var lang = (voice.lang || "").toLowerCase();
    var score = /^en[-_]gb$/i.test(lang) ? 1000 : 0;
    if (/\b(?:male|masculine|man)\b/.test(name)) score += 120;
    if (/\b(?:david|daniel|james|george|mark|guy|ryan|thomas|aaron|arthur|oliver|alex|fred|lee|tom)\b/.test(name)) score += 100;
    if (/\b(?:natural|neural|enhanced|premium|online)\b/.test(name)) score += 15;
    if (/\b(?:female|woman|zira|susan|samantha|karen|victoria|moira|tessa|ava|aria)\b/.test(name)) score -= 120;
    if (voice.default) score += 3;
    return score;
  }

  function create(options) {
    var els = options.els;
    var synth = window.speechSynthesis;
    var supported = !!synth && "SpeechSynthesisUtterance" in window;

    function status(msg, state) { window.Apoc.setStatus(els.status, state || "", msg); }
    function setProgress(value) {
      var pct = Math.max(0, Math.min(100, Math.round(value)));
      if (els.fill) els.fill.style.width = pct + "%";
      if (els.progress) els.progress.setAttribute("aria-valuenow", String(pct));
    }
    function setButtons(playing, paused) {
      if (els.pause) els.pause.disabled = !playing || paused;
      if (els.resume) els.resume.disabled = !playing || !paused;
      if (els.stop) els.stop.disabled = !playing;
    }

    if (!supported) {
      [els.play, els.preview, els.pause, els.resume, els.stop, els.voice, els.speed].forEach(function (n) { if (n) n.disabled = true; });
      status("Listening is not available because this browser does not provide a built-in speech engine. The text can still be read on the page. Try Chrome, Edge, Safari or Firefox on a device with speech voices installed.", "warning");
      return { supported: false, stop: function () {}, refresh: function () {} };
    }

    var voices = [], parts = [], stopped = true, runId = 0, keepAlive = null;

    function recommended() {
      // Do not silently select an American or other English accent as the default.
      var british = voices.filter(function (v) { return /^en[-_]gb$/i.test(v.lang || ""); });
      return british.slice().sort(function (a, b) { return voiceScore(b) - voiceScore(a); })[0] || null;
    }
    function chosenVoice() {
      var uri = els.voice && els.voice.value;
      return voices.filter(function (v) { return v.voiceURI === uri; })[0] || recommended();
    }
    function refreshVoices() {
      var previous = els.voice ? els.voice.value : "";
      voices = synth.getVoices();
      if (!els.voice) return;
      els.voice.replaceChildren();
      var auto = document.createElement("option");
      auto.value = "";
      auto.textContent = "Recommended — British English (en-GB)";
      els.voice.appendChild(auto);
      voices.forEach(function (v) {
        var o = document.createElement("option");
        o.value = v.voiceURI;
        o.textContent = v.name + " — " + v.lang;
        els.voice.appendChild(o);
      });
      els.voice.value = voices.some(function (v) { return v.voiceURI === previous; }) ? previous : "";
    }

    function endRun() {
      stopped = true;
      if (keepAlive) { window.clearInterval(keepAlive); keepAlive = null; }
    }
    function stop(message) {
      endRun();
      runId++;
      synth.cancel();
      setProgress(0);
      setButtons(false, false);
      if (message !== false) status("Reading stopped.");
    }

    function queueReading(id) {
      var total = parts.length;
      var completed = 0;

      // Queue every segment immediately. A slightly larger sentence group
      // reduces hand-offs, while the following segment is already queued.
      var voice = chosenVoice();
      parts.forEach(function (part, partIndex) {
        var u = new SpeechSynthesisUtterance(part);
        u.lang = voice && voice.lang ? voice.lang : "en-GB";
        if (voice) u.voice = voice;
        u.rate = Number(els.speed && els.speed.value) || 0.9;
        u.pitch = 0.9;
        u.volume = 1;

        u.onstart = function () {
          if (stopped || id !== runId) return;
          status("Reading part " + (partIndex + 1) + " of " + total + "…");
          setButtons(true, false);
          setProgress((partIndex / total) * 100);
        };
        u.onend = function () {
          if (stopped || id !== runId) return;
          completed = Math.max(completed, partIndex + 1);
          setProgress((completed / total) * 100);
          if (completed === total) {
            endRun();
            setProgress(100);
            setButtons(false, false);
            status("Reading completed.", "success");
          }
        };
        // Some mobile speech engines pause themselves between queued utterances.
        // Recover immediately unless the reader's pause button was used.
        u.onpause = function () {
          if (stopped || id !== runId || els._userPaused === true) return;
          window.setTimeout(function () {
            if (!stopped && id === runId && els._userPaused !== true && synth.paused) {
              synth.resume();
            }
          }, 120);
        };
        u.onerror = function (event) {
          if (stopped || id !== runId || event.error === "canceled" || event.error === "interrupted") return;
          endRun();
          synth.cancel();
          setButtons(false, false);
          status("The browser could not continue speaking (" + event.error + "). Try another voice, or open this page in your device's main browser.", "error");
        };
        synth.speak(u);
      });
    }

    els.play.addEventListener("click", function () {
      var text = String(options.getText() || "").trim();
      if (!text) { status(options.emptyMessage || "There is no text to read yet.", "warning"); return; }
      refreshVoices();
      stop(false);
      parts = splitForSpeech(text, 320);
      runId++;
      var id = runId;
      stopped = false;
      els._userPaused = false;
      // Mobile browsers can leave the speech queue paused without user input.
      // Check frequently so recovery does not become a multi-second silence.
      keepAlive = window.setInterval(function () {
        if (!stopped && synth.paused && els._userPaused !== true) synth.resume();
      }, 500);
      setProgress(0);
      status("Starting…");
      setButtons(true, false);
      queueReading(id); // Queue from the user's tap so mobile browsers allow playback.
    });

    if (els.preview) els.preview.addEventListener("click", function () {
      refreshVoices();
      synth.cancel();
      var u = new SpeechSynthesisUtterance("Welcome to Apocalypsis School of Theology. This is a preview of your selected reading voice.");
      var voice = chosenVoice();
      u.lang = voice && voice.lang ? voice.lang : "en-GB";
      if (voice) u.voice = voice;
      u.rate = Number(els.speed && els.speed.value) || 0.9;
      u.pitch = 0.9;
      u.onstart = function () { status(voice ? "Previewing " + voice.name + "…" : "Previewing British English (en-GB)…"); };
      u.onend = function () { status("Voice preview finished."); };
      u.onerror = function (e) { status("Voice preview failed (" + e.error + "). Try another voice.", "error"); };
      synth.speak(u);
    });

    els.pause.addEventListener("click", function () {
      if (synth.speaking && !synth.paused) {
        els._userPaused = true;
        synth.pause();
        setButtons(true, true);
        status("Reading paused.");
      }
    });
    els.resume.addEventListener("click", function () {
      if (synth.paused) {
        els._userPaused = false;
        synth.resume();
        setButtons(true, false);
        status("Reading resumed.");
      }
    });
    els.stop.addEventListener("click", function () { els._userPaused = false; stop(); });
    window.addEventListener("pagehide", function () { synth.cancel(); });

    refreshVoices();
    if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", refreshVoices);
    else synth.onvoiceschanged = refreshVoices;
    setButtons(false, false);
    setProgress(0);
    return { supported: true, stop: stop, refresh: refreshVoices };
  }

  window.ApocSpeech = { create: create };
})();
