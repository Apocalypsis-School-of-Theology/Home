/* ==========================================================================
   media.js — YouTube video player (privacy-enhanced embed, never autoplays)
   Accepts only real YouTube video addresses (watch, youtu.be, embed, shorts, live).
   The embed uses youtube-nocookie.com and is created only when the visitor presses Play.
   ========================================================================== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var topic = $("yt-topic"), title = $("yt-title"), url = $("yt-url");
  var playBtn = $("yt-play"), clearBtn = $("yt-clear"), statusEl = $("yt-status");
  var stage = $("yt-stage"), frameBox = $("yt-frame-box"), caption = $("yt-caption"), openLink = $("yt-open");
  if (!playBtn) return;

  function videoId(raw) {
    var u;
    try { u = new URL(String(raw).trim()); } catch (e) { return ""; }
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    var host = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
    var id = "";
    if (host === "youtu.be") id = u.pathname.split("/").filter(Boolean)[0] || "";
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v") || "";
      else { var parts = u.pathname.split("/").filter(Boolean); if (["embed", "shorts", "live", "v"].indexOf(parts[0]) > -1) id = parts[1] || ""; }
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
  }
  window.ApocYouTubeId = videoId;   // exposed so the parser can be tested

  function fieldError(el, msg) {
    el.setAttribute("aria-invalid", "true");
    window.Apoc.setStatus(statusEl, "error", msg); el.focus();
  }

  playBtn.addEventListener("click", function () {
    [topic, url].forEach(function (n) { n.removeAttribute("aria-invalid"); });
    if (!topic.value) { fieldError(topic, "Choose a subject area first."); return; }
    var id = videoId(url.value);
    if (!url.value.trim()) { fieldError(url, "Paste a YouTube video address first."); return; }
    if (!id) { fieldError(url, "That is not a valid YouTube video address. Use a link such as https://www.youtube.com/watch?v=VIDEO_ID or https://youtu.be/VIDEO_ID."); return; }
    if (typeof navigator.onLine === "boolean" && !navigator.onLine) { window.Apoc.setStatus(statusEl, "error", "You appear to be offline. Reconnect and try again."); return; }

    frameBox.replaceChildren();
    var frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?rel=0";   // no autoplay parameter
    frame.title = (title.value.trim() || "YouTube video") + " (YouTube)";
    frame.allow = "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.setAttribute("allowfullscreen", "");
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.addEventListener("load", function () {
      window.Apoc.setStatus(statusEl, "success", "Player loaded. If YouTube reports that the video is unavailable, the owner may have disabled embedding or removed it — use “Open on YouTube”.");
    });
    window.Apoc.setStatus(statusEl, "loading", "Loading the player…");
    frameBox.appendChild(frame);
    caption.textContent = (title.value.trim() ? title.value.trim() + " · " : "") + "Subject: " + topic.value;
    openLink.href = "https://www.youtube.com/watch?v=" + id;
    stage.hidden = false;
  });

  clearBtn.addEventListener("click", function () {
    frameBox.replaceChildren(); stage.hidden = true; url.value = ""; title.value = ""; topic.value = "";
    [topic, url].forEach(function (n) { n.removeAttribute("aria-invalid"); });
    window.Apoc.setStatus(statusEl, "", "Player cleared. Choose a subject and paste another YouTube link.");
  });
  url.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); playBtn.click(); } });
})();
