/* ==========================================================================
   speech-reader.js — text-to-speech controls (browser's built-in voices)
   Used by the dynamic lesson reader ("Listen to this lesson").
   Supports: play, pause, resume, stop, voice selection, speed selection,
   and a seekable reading-progress slider.
   Defaults to British English (en-GB) when using the recommended voice.
   ========================================================================== */
(function () {
  "use strict";

  function splitForSpeech(text, maxLength) {
    var sentences = [];
    var boundary = /[.!?](?:["'”’)]*)?(?=\s|$)/g;
    var start = 0;
    var match;

    while ((match = boundary.exec(text)) !== null) {
      var end = match.index + match[0].length;
      var sentenceStart = start;
      while (sentenceStart < end && /\s/.test(text.charAt(sentenceStart))) sentenceStart++;
      var sentenceEnd = end;
      while (sentenceEnd > sentenceStart && /\s/.test(text.charAt(sentenceEnd - 1))) sentenceEnd--;
      if (sentenceEnd > sentenceStart) {
        sentences.push({ text: text.slice(sentenceStart, sentenceEnd), start: sentenceStart, end: sentenceEnd });
      }
      start = end;
      while (start < text.length && /\s/.test(text.charAt(start))) start++;
    }

    var tailStart = start;
    while (tailStart < text.length && /\s/.test(text.charAt(tailStart))) tailStart++;
    var tailEnd = text.length;
    while (tailEnd > tailStart && /\s/.test(text.charAt(tailEnd - 1))) tailEnd--;
    if (tailEnd > tailStart) {
      sentences.push({ text: text.slice(tailStart, tailEnd), start: tailStart, end: tailEnd });
    }
    if (!sentences.length && text.trim()) {
      var leading = text.indexOf(text.trim());
      sentences.push({ text: text.trim(), start: leading, end: leading + text.trim().length });
    }

    var output = [];
    var current = null;

    function pushCurrent() {
      if (current) output.push(current);
      current = null;
    }

    sentences.forEach(function (sentence) {
      if (sentence.text.length > maxLength) {
        pushCurrent();
        var pos = sentence.start;
        while (pos < sentence.end) {
          var limit = Math.min(pos + maxLength, sentence.end);
          var cut = limit;
          if (limit < sentence.end) {
            var space = text.lastIndexOf(" ", limit);
            if (space > pos + Math.floor(maxLength * 0.55)) cut = space;
          }
          while (cut > pos && /\s/.test(text.charAt(cut - 1))) cut--;
          if (cut <= pos) cut = limit;
          output.push({ text: text.slice(pos, cut).trim(), start: pos, end: cut });
          pos = cut;
          while (pos < sentence.end && /\s/.test(text.charAt(pos))) pos++;
        }
      } else if (!current) {
        current = { text: sentence.text, start: sentence.start, end: sentence.end };
      } else if ((current.text + " " + sentence.text).length <= maxLength) {
        current.text += " " + sentence.text;
        current.end = sentence.end;
      } else {
        pushCurrent();
        current = { text: sentence.text, start: sentence.start, end: sentence.end };
      }
    });

    pushCurrent();
    return output.filter(function (part) { return part.text; });
  }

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

    function status(msg, state) {
      if (window.Apoc && typeof window.Apoc.setStatus === "function") window.Apoc.setStatus(els.status, state || "", msg);
      else if (els.status) els.status.textContent = msg;
    }

    function setProgress(position) {
      var length = fullText.length;
      currentPosition = Math.max(0, Math.min(length, Math.floor(position || 0)));
      var percent = length ? (currentPosition / length) * 100 : 0;
      if (!seeking && els.progress) {
        var max = Number(els.progress.max) || 1000;
        els.progress.value = String(Math.round((percent / 100) * max));
      }
      if (!seeking) {
        if (els.progress) els.progress.setAttribute("aria-valuetext", Math.round(percent) + "% complete");
        if (els.progressLabel) els.progressLabel.textContent = Math.round(percent) + "%";
      }
    }

    function setPreviewProgress(value) {
      var max = els.progress ? (Number(els.progress.max) || 1000) : 1000;
      var percent = Math.round((Number(value) / max) * 100);
      if (els.progressLabel) els.progressLabel.textContent = percent + "%";
      if (els.progress) els.progress.setAttribute("aria-valuetext", percent + "% selected");
    }

    function setButtons(isActive, isPaused) {
      if (els.pause) els.pause.disabled = !isActive || isPaused;
      if (els.resume) els.resume.disabled = !isActive || !isPaused;
      if (els.stop) els.stop.disabled = !isActive;
    }

    if (!supported) {
      [els.play, els.preview, els.pause, els.resume, els.stop, els.voice, els.speed, els.progress].forEach(function (node) {
        if (node) node.disabled = true;
      });
      status("Listening is not available because this browser does not provide a built-in speech engine. The text can still be read on the page. Try Chrome, Edge, Safari or Firefox on a device with speech voices installed.", "warning");
      return { supported: false, stop: function () {}, refresh: function () {} };
    }

    var voices = [];
    var fullText = "";
    var parts = [];
    var active = false;
    var manuallyPaused = false;
    var pendingRestartOnResume = false;
    var runId = 0;
    var keepAlive = null;
    var currentPosition = 0;
    var seeking = false;

    function recommended() {
      var british = voices.filter(function (voice) { return /^en[-_]gb$/i.test(voice.lang || ""); });
      return british.slice().sort(function (a, b) { return voiceScore(b) - voiceScore(a); })[0] || null;
    }

    function chosenVoice() {
      var uri = els.voice && els.voice.value;
      return voices.filter(function (voice) { return voice.voiceURI === uri; })[0] || recommended();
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
      voices.forEach(function (voice) {
        var option = document.createElement("option");
        option.value = voice.voiceURI;
        option.textContent = voice.name + " — " + voice.lang;
        els.voice.appendChild(option);
      });
      els.voice.value = voices.some(function (voice) { return voice.voiceURI === previous; }) ? previous : "";
    }

    function clearKeepAlive() {
      if (keepAlive) {
        window.clearInterval(keepAlive);
        keepAlive = null;
      }
    }

    function finishRun(message) {
      active = false;
      manuallyPaused = false;
      pendingRestartOnResume = false;
      clearKeepAlive();
      setButtons(false, false);
      if (message) status(message, "success");
    }

    function stop(message) {
      runId++;
      active = false;
      manuallyPaused = false;
      pendingRestartOnResume = false;
      clearKeepAlive();
      synth.cancel();
      setProgress(0);
      setButtons(false, false);
      if (message !== false) status("Reading stopped.");
    }

    function makeUtterance(part, partIndex, total, id, voice) {
      var utterance = new SpeechSynthesisUtterance(part.text);
      utterance.lang = voice && voice.lang ? voice.lang : "en-GB";
      if (voice) utterance.voice = voice;
      utterance.rate = Number(els.speed && els.speed.value) || 0.9;
      utterance.pitch = 0.9;
      utterance.volume = 1;

      utterance.onstart = function () {
        if (!active || id !== runId) return;
        setProgress(part.start);
        status("Reading part " + (partIndex + 1) + " of " + total + "…");
        setButtons(true, manuallyPaused);
        if (manuallyPaused) synth.pause();
      };

      utterance.onboundary = function (event) {
        if (!active || id !== runId || manuallyPaused) return;
        if (typeof event.charIndex === "number") setProgress(part.start + event.charIndex);
      };

      utterance.onend = function () {
        if (!active || id !== runId) return;
        setProgress(part.end);
        if (partIndex === total - 1) {
          currentPosition = fullText.length;
          setProgress(fullText.length);
          finishRun("Reading completed.");
        }
      };

      utterance.onpause = function () {
        if (!active || id !== runId) return;
        if (manuallyPaused) {
          setButtons(true, true);
          return;
        }
        // Some mobile speech engines pause themselves. Recover without
        // overriding a pause explicitly requested by the reader.
        window.setTimeout(function () {
          if (active && id === runId && !manuallyPaused && synth.paused) synth.resume();
        }, 120);
      };

      utterance.onerror = function (event) {
        if (!active || id !== runId || event.error === "canceled" || event.error === "interrupted") return;
        finishRun("");
        synth.cancel();
        status("The browser could not continue speaking (" + event.error + "). Try another voice, or open this page in your device's main browser.", "error");
      };
      return utterance;
    }

    function startFrom(position) {
      if (!fullText) {
        status(options.emptyMessage || "There is no text to read yet.", "warning");
        return;
      }

      runId++;
      var id = runId;
      clearKeepAlive();
      synth.cancel();

      var offset = Math.max(0, Math.min(fullText.length, Math.floor(position || 0)));
      if (offset >= fullText.length) offset = 0;
      parts = splitForSpeech(fullText.slice(offset), 320).map(function (part) {
        return { text: part.text, start: part.start + offset, end: part.end + offset };
      });
      if (!parts.length) {
        currentPosition = 0;
        setProgress(0);
        finishRun("There is no text to read.");
        return;
      }

      active = true;
      manuallyPaused = false;
      pendingRestartOnResume = false;
      setProgress(offset);
      setButtons(true, false);
      status("Starting…");

      keepAlive = window.setInterval(function () {
        if (active && !manuallyPaused && synth.paused) synth.resume();
      }, 500);

      var voice = chosenVoice();
      parts.forEach(function (part, index) {
        synth.speak(makeUtterance(part, index, parts.length, id, voice));
      });
    }

    function seekToSlider() {
      if (!els.progress) return;
      if (!fullText) fullText = String(options.getText() || "").replace(/\s+/g, " ").trim();
      if (!fullText) return;
      var max = Number(els.progress.max) || 1000;
      var ratio = Math.max(0, Math.min(1, Number(els.progress.value) / max));
      var target = Math.round(ratio * fullText.length);
      var wasActive = active;
      var wasPaused = manuallyPaused;
      seeking = false;

      if (wasActive && wasPaused) {
        // Keep a user-requested pause intact. Resume will start at the new point.
        runId++;
        clearKeepAlive();
        synth.cancel();
        currentPosition = target;
        active = true;
        manuallyPaused = true;
        pendingRestartOnResume = true;
        setProgress(target);
        setButtons(true, true);
        status("Position selected. Resume to continue.");
      } else if (wasActive) {
        startFrom(target);
        status("Reading from selected position…");
      } else {
        currentPosition = target;
        setProgress(target);
        status(target ? "Position selected. Select Read aloud to continue." : "Ready. Select Read aloud.");
      }
    }

    els.play.addEventListener("click", function () {
      var rawText = String(options.getText() || "");
      fullText = rawText.replace(/\s+/g, " ").trim();
      if (!fullText) {
        status(options.emptyMessage || "There is no text to read yet.", "warning");
        return;
      }
      refreshVoices();
      if (currentPosition >= fullText.length) currentPosition = 0;
      startFrom(currentPosition);
    });

    if (els.preview) els.preview.addEventListener("click", function () {
      refreshVoices();
      if (active) stop(false);
      else synth.cancel();
      var utterance = new SpeechSynthesisUtterance("Welcome to Apocalypsis School of Theology. This is a preview of your selected reading voice.");
      var voice = chosenVoice();
      utterance.lang = voice && voice.lang ? voice.lang : "en-GB";
      if (voice) utterance.voice = voice;
      utterance.rate = Number(els.speed && els.speed.value) || 0.9;
      utterance.pitch = 0.9;
      utterance.onstart = function () { status(voice ? "Previewing " + voice.name + "…" : "Previewing British English (en-GB)…"); };
      utterance.onend = function () { status("Voice preview finished."); };
      utterance.onerror = function (event) { status("Voice preview failed (" + event.error + "). Try another voice.", "error"); };
      synth.speak(utterance);
    });

    els.pause.addEventListener("click", function () {
      // Do not depend on synth.speaking here: some mobile engines report it
      // as false during queue hand-offs even though reading is still active.
      if (!active || manuallyPaused) return;
      manuallyPaused = true;
      synth.pause();
      setButtons(true, true);
      status("Reading paused.");
    });

    els.resume.addEventListener("click", function () {
      if (!active || !manuallyPaused) return;
      if (pendingRestartOnResume) {
        startFrom(currentPosition);
        status("Reading resumed from selected position.");
        return;
      }
      manuallyPaused = false;
      synth.resume();
      setButtons(true, false);
      status("Reading resumed.");
    });

    els.stop.addEventListener("click", function () { stop(); });

    if (els.progress) {
      els.progress.addEventListener("input", function () {
        seeking = true;
        setPreviewProgress(els.progress.value);
      });
      els.progress.addEventListener("change", seekToSlider);
      els.progress.addEventListener("blur", function () {
        if (seeking) seekToSlider();
      });
    }

    window.addEventListener("pagehide", function () {
      runId++;
      active = false;
      clearKeepAlive();
      synth.cancel();
    });

    refreshVoices();
    if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", refreshVoices);
    else synth.onvoiceschanged = refreshVoices;
    setButtons(false, false);
    setProgress(0);
    return { supported: true, stop: stop, refresh: refreshVoices };
  }

  window.ApocSpeech = { create: create };
})();
