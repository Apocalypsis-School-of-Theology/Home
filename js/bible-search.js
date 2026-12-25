/* ========================================================================
   bible-search.js — intelligent, shared Bible passage search.
   Uses the site's canonical Bible book list, tolerates partial/misspelled
   book names, interprets nearby chapter/verse numbers, and shows live links.
   ======================================================================== */
(function () {
  "use strict";

  var form = document.getElementById("nav-bible-search");
  var input = document.getElementById("nav-bible-search-input");
  var error = document.getElementById("nav-bible-search-error");
  if (!form || !input || !error || !Array.isArray(window.ApocBooks)) return;

  var books = window.ApocBooks;
  var currentScript = document.currentScript;
  var scriptUrl = currentScript && currentScript.src ? currentScript.src : window.location.href;
  var aliases = buildBookAliases();
  var activeIndex = -1;
  var currentSuggestions = [];
  var suggestionButtons = [];

  var suggestions = document.createElement("div");
  suggestions.className = "nav-bible-search__suggestions";
  suggestions.id = "nav-bible-search-suggestions";
  suggestions.setAttribute("role", "listbox");
  suggestions.setAttribute("aria-label", "Suggested Bible passages");
  suggestions.hidden = true;
  form.insertBefore(suggestions, error);
  input.placeholder = "Search Bible passage or verse";
  input.setAttribute("aria-label", "Search Bible passage or verse");
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", suggestions.id);
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-describedby", error.id);

  function normalizeWord(value) {
    var word = String(value || "").toLowerCase();
    var ordinal = word.match(/^(\d+)(?:st|nd|rd|th)$/);
    if (ordinal) return ordinal[1];
    var numbers = {
      first: "1", one: "1", second: "2", two: "2", third: "3", three: "3",
      four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
      eleven: "11", twelve: "12", thirteen: "13", fourteen: "14", fifteen: "15",
      sixteen: "16", seventeen: "17", eighteen: "18", nineteen: "19", twenty: "20",
      thirty: "30", forty: "40", fifty: "50", sixty: "60", seventy: "70",
      eighty: "80", ninety: "90"
    };
    return Object.prototype.hasOwnProperty.call(numbers, word) ? numbers[word] : word;
  }

  function tokenize(text) {
    var rawTokens = [], expression = /\d+(?:st|nd|rd|th)?|[a-z]+/gi, match;
    while ((match = expression.exec(text)) !== null) {
      rawTokens.push({ raw: match[0], start: match.index, end: match.index + match[0].length });
    }

    var numberWords = {
      one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
      ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
      sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
      forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90
    };
    var result = [];

    for (var i = 0; i < rawTokens.length; i++) {
      var raw = rawTokens[i];
      var word = raw.raw.toLowerCase();
      var numberValue = Object.prototype.hasOwnProperty.call(numberWords, word) ? numberWords[word] : null;
      var start = raw.start, end = raw.end, rawText = raw.raw;

      // Join spoken compound numbers such as "twenty eight" and "one hundred twenty".
      if (numberValue !== null && numberValue >= 20 && numberValue < 100 && numberValue % 10 === 0 && i + 1 < rawTokens.length) {
        var unitWord = rawTokens[i + 1].raw.toLowerCase();
        if (numberWords[unitWord] >= 1 && numberWords[unitWord] <= 9) {
          numberValue += numberWords[unitWord];
          end = rawTokens[i + 1].end;
          rawText = text.slice(start, end);
          i++;
        }
      } else if (numberValue !== null && numberValue >= 1 && numberValue <= 9 && i + 1 < rawTokens.length && rawTokens[i + 1].raw.toLowerCase() === "hundred") {
        numberValue *= 100;
        end = rawTokens[i + 1].end;
        i++;
        if (i + 1 < rawTokens.length && rawTokens[i + 1].raw.toLowerCase() === "and") i++;
        if (i + 1 < rawTokens.length) {
          var tensWord = rawTokens[i + 1].raw.toLowerCase();
          if (numberWords[tensWord] >= 20 && numberWords[tensWord] < 100 && numberWords[tensWord] % 10 === 0) {
            numberValue += numberWords[tensWord];
            end = rawTokens[i + 1].end;
            i++;
            if (i + 1 < rawTokens.length) {
              var finalUnit = rawTokens[i + 1].raw.toLowerCase();
              if (numberWords[finalUnit] >= 1 && numberWords[finalUnit] <= 9) {
                numberValue += numberWords[finalUnit];
                end = rawTokens[i + 1].end;
                i++;
              }
            }
          }
        }
        rawText = text.slice(start, end);
      }

      var value = numberValue !== null ? String(numberValue) : normalizeWord(raw.raw);
      result.push({
        value: value,
        raw: rawText,
        start: start,
        end: end,
        index: result.length,
        kind: /^\d+$/.test(value) ? "number" : "word"
      });
    }
    return result;
  }

  function wordsFromPhrase(phrase) {
    var found = String(phrase).toLowerCase().match(/\d+(?:st|nd|rd|th)?|[a-z]+/g) || [];
    return found.map(normalizeWord);
  }

  function buildBookAliases() {
    var result = [];
    var alternate = {
      GEN: ["Gen"], EXO: ["Ex"], LEV: ["Lev"], NUM: ["Num"], DEU: ["Deut"],
      JOS: ["Josh"], JDG: ["Judg"], PSA: ["Psalm", "Ps"], PRO: ["Prov"],
      ECC: ["Eccl"], SNG: ["Song of Songs", "Song Solomon", "Canticles"],
      EZK: ["Ezek", "Eze"], DAN: ["Dan"], HOS: ["Hos"], JOL: ["Joel"],
      AMO: ["Amos"], OBA: ["Obad"], MIC: ["Mic"], NAM: ["Nah"],
      HAB: ["Hab"], ZEP: ["Zeph"], HAG: ["Hag"], ZEC: ["Zech"], MAL: ["Mal"],
      MAT: ["Matt", "Mt"], MRK: ["Mk"], LUK: ["Lk"], JHN: ["Jn"], ACT: ["Acts of the Apostles"],
      ROM: ["Rom"], GAL: ["Gal"], EPH: ["Eph"], PHP: ["Phil"], COL: ["Col"],
      HEB: ["Heb"], JAS: ["Jm"], REV: ["Rev", "Revelations", "Revelation of John"]
    };

    books.forEach(function (book, bookIndex) {
      var phrases = [{ words: wordsFromPhrase(book.name), penalty: 1 }];
      var numberPrefix = book.name.match(/^([123])\s+(.+)$/);

      if (numberPrefix) {
        var number = numberPrefix[1];
        var ordinal = number === "1" ? "first" : (number === "2" ? "second" : "third");
        var numberWord = number === "1" ? "one" : (number === "2" ? "two" : "three");
        var rest = wordsFromPhrase(numberPrefix[2]);
        phrases.push({ words: [number].concat(rest), penalty: 1 });
        phrases.push({ words: [ordinal].concat(rest).map(normalizeWord), penalty: 1 });
        phrases.push({ words: [numberWord].concat(rest).map(normalizeWord), penalty: 1 });
        // A book number is often omitted in everyday speech ("Corinthians").
        phrases.push({ words: rest, penalty: 0.83 });
      }

      (alternate[book.id] || []).forEach(function (phrase) {
        phrases.push({ words: wordsFromPhrase(phrase), penalty: 1 });
      });

      var seen = {};
      phrases.forEach(function (phrase) {
        var key = phrase.words.join(" ") + "|" + phrase.penalty;
        if (!phrase.words.length || seen[key]) return;
        seen[key] = true;
        result.push({ book: book, bookIndex: bookIndex, words: phrase.words, penalty: phrase.penalty });
      });
    });
    return result;
  }

  function editDistance(a, b) {
    var previous = [], current = [], i, j;
    for (j = 0; j <= b.length; j++) previous[j] = j;
    for (i = 1; i <= a.length; i++) {
      current[0] = i;
      for (j = 1; j <= b.length; j++) {
        current[j] = Math.min(
          current[j - 1] + 1,
          previous[j] + 1,
          previous[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)
        );
      }
      previous = current.slice(0);
    }
    return previous[b.length];
  }

  function tokenSimilarity(queryWord, bookWord) {
    if (queryWord === bookWord) return 1;
    if (queryWord.length < 3 || bookWord.length < 3) return 0;
    if (bookWord.indexOf(queryWord) === 0) {
      return 0.88 + 0.10 * (queryWord.length / bookWord.length);
    }
    var distance = editDistance(queryWord, bookWord);
    var longest = Math.max(queryWord.length, bookWord.length);
    if (distance === 1 && longest >= 4) return 0.82;
    if (distance === 2 && longest >= 7) return 0.74;
    return 0;
  }

  function matchAlias(alias, tokens) {
    var best = null;
    var commonWords = ["a", "an", "and", "about", "at", "bible", "book", "can", "for", "from", "get", "i", "in", "is", "it", "like", "me", "my", "of", "on", "open", "our", "passage", "please", "read", "show", "the", "this", "to", "want", "what", "with", "you"];

    function search(aliasIndex, tokenStart, chosen, totalSimilarity) {
      if (aliasIndex >= alias.words.length) {
        var gaps = chosen[chosen.length - 1] - chosen[0] + 1 - chosen.length;
        var average = totalSimilarity / chosen.length;
        var score = (average - gaps * 0.025) * alias.penalty;
        if (!best || score > best.score) {
          var selectedTokens = chosen.map(function (index) { return tokens[index]; });
          best = {
            score: score,
            indices: chosen.slice(0),
            start: selectedTokens[0].start,
            end: selectedTokens[selectedTokens.length - 1].end,
            firstIndex: chosen[0],
            lastIndex: chosen[chosen.length - 1]
          };
        }
        return;
      }

      var limit = Math.min(tokens.length, tokenStart + 4);
      for (var i = tokenStart; i < limit; i++) {
        if (commonWords.indexOf(tokens[i].value) !== -1 && tokens[i].value !== alias.words[aliasIndex]) continue;
        var similarity = tokenSimilarity(tokens[i].value, alias.words[aliasIndex]);
        if (similarity < 0.70) continue;
        search(aliasIndex + 1, i + 1, chosen.concat([i]), totalSimilarity + similarity);
      }
    }

    if (!alias.words.length || !tokens.length) return null;
    for (var start = 0; start < tokens.length; start++) {
      search(0, start, [], 0);
    }
    return best;
  }

  function explicitOrdinalBefore(match, tokens) {
    for (var i = match.firstIndex - 1; i >= Math.max(0, match.firstIndex - 3); i--) {
      var value = tokens[i].value;
      if (/^[123]$/.test(value)) return value;
      if (value === "and" || value === "of" || value === "the" || value === "book") continue;
      break;
    }
    return null;
  }

  function findBookMatches(tokens) {
    var matches = [];
    books.forEach(function (book) {
      var best = null;
      aliases.forEach(function (alias) {
        if (alias.book.id !== book.id) return;
        var found = matchAlias(alias, tokens);
        if (found && (!best || found.score > best.score)) best = found;
      });
      if (!best || best.score < 0.70) return;

      var ordinal = explicitOrdinalBefore(best, tokens);
      var matchedOrdinal = null;
      best.indices.forEach(function (tokenIndex) {
        var token = tokens[tokenIndex];
        if (token.kind === "number" && /^[123]$/.test(token.value) && tokenIndex < best.lastIndex) matchedOrdinal = token.value;
      });
      if (matchedOrdinal) ordinal = matchedOrdinal;
      var numberedBook = book.name.match(/^([123])\s+(.+)$/);
      if (numberedBook && ordinal && ordinal !== numberedBook[1]) return;

      // "John" normally means the Gospel; numbered letters are shown when
      // the user actually supplies their number ("1 John", "2 John", etc.).
      if (numberedBook && !ordinal) {
        var unnumberedTwin = books.some(function (other) {
          return other.name.toLowerCase() === numberedBook[2].toLowerCase();
        });
        if (unnumberedTwin) return;
      }
      // Conversely, an explicit number before a shared name rules out the
      // unnumbered book (for example, "1 John" is not the Gospel of John).
      if (!numberedBook) {
        var numberedTwin = books.some(function (other) {
          var twin = other.name.match(/^([123])\s+(.+)$/);
          return twin && twin[2].toLowerCase() === book.name.toLowerCase();
        });
        if (numberedTwin && ordinal) return;
      }

      matches.push({ book: book, bookIndex: books.indexOf(book), match: best });
    });
    return matches;
  }

  function matchDistance(numberToken, match) {
    if (numberToken.end <= match.start) return match.start - numberToken.end;
    if (numberToken.start >= match.end) return numberToken.start - match.end;
    return 0;
  }

  function groupBookMatches(matches) {
    var groups = [];
    matches.forEach(function (candidate) {
      var group = null;
      for (var i = 0; i < groups.length; i++) {
        if (groups[i].match.start === candidate.match.start && groups[i].match.end === candidate.match.end) {
          group = groups[i];
          break;
        }
      }
      if (!group) {
        group = { match: candidate.match, candidates: [], numbers: [] };
        groups.push(group);
      }
      group.candidates.push(candidate);
    });
    return groups;
  }

  function assignNumbersToGroups(tokens, groups) {
    var allNumbers = tokens.filter(function (token) { return token.kind === "number"; });
    var matchedNumberIndices = {};
    groups.forEach(function (group) {
      group.match.indices.forEach(function (index) { matchedNumberIndices[index] = true; });
    });
    allNumbers.forEach(function (numberToken) {
      if (matchedNumberIndices[numberToken.index]) return;
      var bestGroup = null, bestDistance = Infinity;
      groups.forEach(function (group) {
        var distance = matchDistance(numberToken, group.match);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestGroup = group;
        }
      });
      if (bestGroup) bestGroup.numbers.push(numberToken);
    });
  }

  function isCue(token, type) {
    if (!token || token.kind !== "word") return false;
    if (type === "verse") {
      return token.value === "v" || token.value === "vs" || token.value === "ver" || token.value === "vers" || token.value === "verse" || token.value === "verses" || token.value.indexOf("vers") === 0;
    }
    return token.value === "ch" || token.value === "chap" || token.value === "chapter" || token.value === "chapters" || token.value.indexOf("chap") === 0;
  }

  function cueDistance(numberToken, tokens, type) {
    var best = Infinity;
    // A chapter/verse label normally comes before the number it describes.
    for (var i = Math.max(0, numberToken.index - 2); i < numberToken.index; i++) {
      if (isCue(tokens[i], type)) {
        var blocked = false;
        var from = Math.min(i, numberToken.index), to = Math.max(i, numberToken.index);
        for (var j = from + 1; j < to; j++) {
          if (tokens[j].kind === "number") blocked = true;
        }
        if (!blocked) best = Math.min(best, Math.abs(i - numberToken.index));
      }
    }
    return best;
  }

  function numberAtStart(numbers, start, value) {
    for (var i = 0; i < numbers.length; i++) {
      if (numbers[i].start === start && Number(numbers[i].value) === Number(value)) return numbers[i];
    }
    return null;
  }

  function findColonReference(text, group, tokens) {
    var expression = /(\d+)\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?/g;
    var found, best = null;
    while ((found = expression.exec(text)) !== null) {
      var first = numberAtStart(group.numbers, found.index, found[1]);
      var secondStart = found.index + found[0].indexOf(found[2], found[1].length);
      var second = numberAtStart(group.numbers, secondStart, found[2]);
      if (!first || !second) continue;
      var distance = matchDistance(first, group.match);
      if (!best || distance < best.distance) {
        best = { chapter: Number(found[1]), from: Number(found[2]), to: found[3] ? Number(found[3]) : null, distance: distance };
      }
    }
    return best;
  }

  function findVerseRange(text, token) {
    if (!token) return null;
    var after = text.slice(token.end, token.end + 28);
    var match = after.match(/^\s*[-–]\s*(\d+)/) || after.match(/^\s*(?:to|through)\s+(\d+)/i);
    return match ? Number(match[1]) : null;
  }

  function findFollowingVerseEnd(tokens, numbers, firstVerse) {
    for (var i = 0; i < numbers.length; i++) {
      var candidate = numbers[i];
      if (candidate.start <= firstVerse.end || candidate.index - firstVerse.index > 4) continue;
      var allowed = true;
      for (var j = firstVerse.index + 1; j < candidate.index; j++) {
        var between = tokens[j];
        if (between.kind === "number") { allowed = false; break; }
        if (["and", "to", "through", "verse", "verses", "vers", "ver"].indexOf(between.value) === -1) {
          allowed = false;
          break;
        }
      }
      if (allowed) return Number(candidate.value);
    }
    return null;
  }

  function parseReference(text, tokens, group, book) {
    var numbers = group.numbers.slice(0).sort(function (a, b) { return a.start - b.start; });
    var colon = findColonReference(text, group, tokens);
    var chapterMarked = [], verseMarked = [], unmarked = [];

    numbers.forEach(function (n) {
      var chapterCue = cueDistance(n, tokens, "chapter");
      var verseCue = cueDistance(n, tokens, "verse");
      if (chapterCue !== Infinity) chapterMarked.push({ token: n, distance: chapterCue });
      else if (verseCue !== Infinity) verseMarked.push({ token: n, distance: verseCue });
      else unmarked.push(n);
    });

    var chapter = null, from = null, to = null;
    var verseRangeEnd = null;
    if (!colon && verseMarked.length === 1) {
      verseRangeEnd = findVerseRange(text, verseMarked[0].token) || findFollowingVerseEnd(tokens, numbers, verseMarked[0].token);
      if (verseRangeEnd !== null) {
        unmarked = unmarked.filter(function (n) {
          return !(n.start > verseMarked[0].token.start && Number(n.value) === Number(verseRangeEnd));
        });
      }
    }
    var verseOnly = verseMarked.length > 0 && chapterMarked.length === 0 && unmarked.length === 0 && !colon;

    if (chapterMarked.length) {
      chapterMarked.sort(function (a, b) {
        return a.distance - b.distance || matchDistance(a.token, group.match) - matchDistance(b.token, group.match);
      });
      chapter = Number(chapterMarked[0].token.value);
    }

    if (colon) {
      if (chapter === null) chapter = colon.chapter;
      from = colon.from;
      to = colon.to;
    } else if (verseMarked.length) {
      verseMarked.sort(function (a, b) {
        return a.token.start - b.token.start;
      });
      from = Number(verseMarked[0].token.value);
      to = verseMarked.length > 1 ? Number(verseMarked[verseMarked.length - 1].token.value) : verseRangeEnd;
    }

    if (chapter === null && verseMarked.length) {
      // "John verse 16" means the first chapter unless another chapter is supplied.
      var possibleChapter = unmarked.slice(0).sort(function (a, b) {
        return matchDistance(a, group.match) - matchDistance(b, group.match);
      });
      chapter = possibleChapter.length ? Number(possibleChapter[0].value) : 1;
      if (possibleChapter.length) unmarked = unmarked.filter(function (n) { return n.index !== possibleChapter[0].index; });
    }

    if (chapter === null && !verseMarked.length && !colon && unmarked.length) {
      unmarked.sort(function (a, b) {
        return matchDistance(a, group.match) - matchDistance(b, group.match) || a.start - b.start;
      });
      chapter = Number(unmarked[0].value);
      unmarked = unmarked.filter(function (n) { return n.index !== unmarked[0].index; });
    }

    if (chapter === null) chapter = 1;

    // When the user gives two unlabelled numbers, the nearest is the chapter and
    // the next is interpreted as the verse (e.g. "Romans 8 28").
    if (from === null && !verseMarked.length && unmarked.length) {
      unmarked.sort(function (a, b) {
        return matchDistance(a, group.match) - matchDistance(b, group.match) || a.start - b.start;
      });
      from = Number(unmarked[0].value);
      to = findVerseRange(text, unmarked[0]);
    }

    if (!Number.isFinite(chapter) || chapter < 1) chapter = 1;
    var requestedChapter = chapter;
    chapter = Math.min(book.n, Math.max(1, Math.floor(chapter)));

    if (from !== null && (!Number.isFinite(from) || from < 1)) from = null;
    if (to !== null && (!Number.isFinite(to) || to < from)) to = null;
    if (from !== null) from = Math.floor(from);
    if (to !== null) to = Math.floor(to);

    return { chapter: chapter, from: from, to: to, adjusted: requestedChapter !== chapter, requestedChapter: requestedChapter, verseOnly: verseOnly };
  }

  function getSuggestions(text) {
    var tokens = tokenize(text);
    if (!tokens.length) return [];
    var matches = findBookMatches(tokens);
    if (!matches.length) return [];
    var groups = groupBookMatches(matches);
    assignNumbersToGroups(tokens, groups);

    var results = [];
    groups.forEach(function (group) {
      var groupResults = [];
      group.candidates.forEach(function (candidate) {
        var reference = parseReference(text, tokens, group, candidate.book);
        var versePart = reference.from === null ? "" : ":" + reference.from + (reference.to !== null && reference.to !== reference.from ? "-" + reference.to : "");
        groupResults.push({
          book: candidate.book,
          bookIndex: candidate.bookIndex,
          chapter: reference.chapter,
          from: reference.from,
          to: reference.to,
          adjusted: reference.adjusted,
          requestedChapter: reference.requestedChapter,
          score: candidate.match.score,
          position: candidate.match.start,
          kindOrder: 0,
          hint: reference.adjusted ? "Nearest available chapter" : "",
          label: candidate.book.name + " " + reference.chapter + versePart
        });
        // With a verse number but no chapter, offer the plausible chapter
        // interpretation too when that number is a real chapter in this book.
        if (reference.verseOnly && reference.from !== null && reference.from <= candidate.book.n) {
          groupResults.push({
            book: candidate.book,
            bookIndex: candidate.bookIndex,
            chapter: reference.from,
            from: null,
            to: null,
            adjusted: false,
            requestedChapter: reference.from,
            score: candidate.match.score,
            position: candidate.match.start,
            kindOrder: 1,
            hint: "Also possible: chapter " + reference.from,
            label: candidate.book.name + " " + reference.from
          });
        }
      });
      var validResults = groupResults.filter(function (item) { return !item.adjusted; });
      if (validResults.length) groupResults = validResults;
      else groupResults.sort(function (a, b) {
        return b.score - a.score || Math.abs(a.requestedChapter - a.chapter) - Math.abs(b.requestedChapter - b.chapter) || a.bookIndex - b.bookIndex;
      }).splice(1);
      results = results.concat(groupResults);
    });

    results.sort(function (a, b) {
      return b.score - a.score || a.position - b.position || a.bookIndex - b.bookIndex;
    });

    // Remove duplicate labels while preserving the strongest text match.
    var unique = [], seen = {};
    results.forEach(function (item) {
      if (!seen[item.label]) {
        seen[item.label] = true;
        unique.push(item);
      }
    });
    return unique.slice(0, 7);
  }

  function makeDestination(suggestion) {
    var destination = new URL("../bible-reader/index.html", scriptUrl);
    destination.searchParams.set("edition", "kjv");
    destination.searchParams.set("book", suggestion.book.id);
    destination.searchParams.set("chapter", String(suggestion.chapter));
    if (suggestion.from !== null) destination.searchParams.set("from", String(suggestion.from));
    if (suggestion.to !== null) destination.searchParams.set("to", String(suggestion.to));
    return destination.href;
  }

  function openSuggestion(suggestion) {
    if (!suggestion) return;
    window.location.assign(makeDestination(suggestion));
  }

  function hideSuggestions() {
    suggestions.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  }

  function showSuggestions(items) {
    suggestions.replaceChildren();
    suggestionButtons = [];
    currentSuggestions = items;
    activeIndex = -1;

    if (!items.length) {
      hideSuggestions();
      return;
    }

    var heading = document.createElement("div");
    heading.className = "nav-bible-search__suggestion-heading";
    heading.textContent = "Suggested passages";
    suggestions.appendChild(heading);

    items.forEach(function (item, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "nav-bible-search__suggestion";
      button.id = "nav-bible-search-option-" + index;
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", "false");
      button.setAttribute("aria-label", "Open " + item.label);

      var label = document.createElement("span");
      label.className = "nav-bible-search__suggestion-label";
      label.textContent = item.label;
      button.appendChild(label);

      if (item.hint) {
        var note = document.createElement("span");
        note.className = "nav-bible-search__suggestion-note";
        note.textContent = item.hint;
        button.appendChild(note);
      }

      button.addEventListener("mousedown", function (event) { event.preventDefault(); });
      button.addEventListener("click", function () { openSuggestion(item); });
      suggestions.appendChild(button);
      suggestionButtons.push(button);
    });

    suggestions.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function updateActiveSuggestion(nextIndex) {
    if (!suggestionButtons.length) return;
    activeIndex = Math.max(0, Math.min(suggestionButtons.length - 1, nextIndex));
    suggestionButtons.forEach(function (button, index) {
      var selected = index === activeIndex;
      button.setAttribute("aria-selected", selected ? "true" : "false");
      if (selected) input.setAttribute("aria-activedescendant", button.id);
    });
  }

  function updateSuggestions() {
    clearMissing();
    var query = input.value.trim();
    if (!query) {
      currentSuggestions = [];
      hideSuggestions();
      return;
    }
    showSuggestions(getSuggestions(query));
  }

  function showMissing() {
    hideSuggestions();
    error.hidden = false;
    input.setAttribute("aria-invalid", "true");
  }

  function clearMissing() {
    error.hidden = true;
    input.removeAttribute("aria-invalid");
  }

  input.addEventListener("input", updateSuggestions);
  input.addEventListener("keydown", function (event) {
    if (event.key === "ArrowDown" && !suggestions.hidden) {
      event.preventDefault();
      updateActiveSuggestion(activeIndex + 1);
    } else if (event.key === "ArrowUp" && !suggestions.hidden) {
      event.preventDefault();
      updateActiveSuggestion(activeIndex <= 0 ? 0 : activeIndex - 1);
    } else if (event.key === "Escape") {
      hideSuggestions();
    } else if (event.key === "Enter" && activeIndex >= 0 && currentSuggestions[activeIndex]) {
      event.preventDefault();
      openSuggestion(currentSuggestions[activeIndex]);
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearMissing();
    var query = input.value.trim();
    var items = getSuggestions(query);
    if (!query || !items.length) {
      showMissing();
      input.focus();
      return;
    }
    var selected = activeIndex >= 0 && items[activeIndex] ? items[activeIndex] : items[0];
    openSuggestion(selected);
  });

  document.addEventListener("click", function (event) {
    if (!form.contains(event.target)) hideSuggestions();
  });
})();
