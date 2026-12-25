(function () {
  "use strict";

  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer =
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Mobile Navigation Toggle ---------- */
  var navToggle = document.getElementById("nav-toggle");
  var siteNav = document.getElementById("site-nav");

  function closeNav() {
    if (!navToggle || !siteNav) return;
    siteNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", function () {
      var expanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!expanded));
      siteNav.classList.toggle("is-open", !expanded);
    });

    siteNav.addEventListener("click", function (event) {
      if (event.target && event.target.closest("a")) closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });

    document.addEventListener("click", function (event) {
      if (
        siteNav.classList.contains("is-open") &&
        !siteNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        closeNav();
      }
    });
  }

  /* ---------- Ambient Hero Showreel Loop ---------- */
  var ambientVideos = document.querySelectorAll("video[data-ambient-reel]");
  ambientVideos.forEach(function (video) {
    if (reducedMotion) {
      video.pause();
      return;
    }
    video.muted = true;
    var p = video.play();
    if (p && typeof p.catch === "function") {
      p.catch(function () {});
    }
  });

  /* ---------- Copy Helpers ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  document.querySelectorAll("[data-copy-email]").forEach(function (btn) {
    var defaultLabel = btn.textContent;
    var timer = null;
    btn.addEventListener("click", function () {
      var email = btn.getAttribute("data-copy-email") || "frosin@synapseorigin.com";
      copyText(email)
        .then(function () {
          btn.classList.add("is-copied");
          btn.textContent = "Copied email";
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () {
            btn.classList.remove("is-copied");
            btn.textContent = defaultLabel;
          }, 2200);
        })
        .catch(function () {});
    });
  });

  /* ---------- Cinema Reel Showcase: Hover Preview + Coordinated Playback ---------- */
  var reelFrames = document.querySelectorAll(".reel-card .frame");
  var allReelVideos = Array.prototype.slice.call(document.querySelectorAll(".reel-card video"));

  function stopPreview(frame, video) {
    if (!frame.classList.contains("is-previewing")) return;
    frame.classList.remove("is-previewing");
    video.pause();
    try {
      video.currentTime = 0;
    } catch (err) {}
    if (video.getAttribute("data-default-muted") !== "true") {
      video.muted = false;
    }
  }

  reelFrames.forEach(function (frame) {
    var video = frame.querySelector("video");
    var playBtn = frame.querySelector(".reel-play-btn");
    if (!video) return;

    if (video.muted) {
      video.setAttribute("data-default-muted", "true");
    }

    if (playBtn) {
      video.controls = false;

      playBtn.addEventListener("click", function () {
        var wasPreviewing = frame.classList.contains("is-previewing");
        frame.classList.remove("is-previewing");
        if (wasPreviewing) {
          try {
            video.currentTime = 0;
          } catch (err) {}
        }
        video.muted = video.getAttribute("data-default-muted") === "true";
        video.controls = true;
        frame.classList.add("is-playing");
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(function () {});
        }
      });

      if (finePointer && !reducedMotion) {
        frame.addEventListener("mouseenter", function () {
          if (frame.classList.contains("is-playing")) return;
          video.muted = true;
          frame.classList.add("is-previewing");
          var p = video.play();
          if (p && typeof p.catch === "function") {
            p.catch(function () {
              frame.classList.remove("is-previewing");
            });
          }
        });

        frame.addEventListener("mouseleave", function () {
          if (frame.classList.contains("is-playing")) return;
          stopPreview(frame, video);
        });
      }
    }

    video.addEventListener("play", function () {
      if (frame.classList.contains("is-previewing")) return;
      video.controls = true;
      frame.classList.add("is-playing");
      allReelVideos.forEach(function (other) {
        if (other !== video && !other.paused) {
          var otherFrame = other.closest(".frame");
          if (otherFrame && otherFrame.classList.contains("is-previewing")) {
            stopPreview(otherFrame, other);
          } else {
            other.pause();
          }
        }
      });
    });

    video.addEventListener("ended", function () {
      if (frame.classList.contains("is-previewing")) {
        try {
          video.currentTime = 0;
          video.play();
        } catch (err) {}
        return;
      }
      frame.classList.remove("is-playing");
      if (playBtn) video.controls = false;
    });

    video.addEventListener("pause", function () {
      if (frame.classList.contains("is-previewing")) return;
      if (video.currentTime === 0 || video.ended) {
        frame.classList.remove("is-playing");
        if (playBtn) video.controls = false;
      }
    });
  });

  /* ---------- Category Filters (SO Promo Studio) ---------- */
  var filterButtons = document.querySelectorAll(".filter-btn[data-filter]");
  var filterableCards = document.querySelectorAll(".reel-card[data-category]");

  if (filterButtons.length && filterableCards.length) {
    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var selected = btn.getAttribute("data-filter") || "all";
        filterButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", String(other === btn));
        });

        filterableCards.forEach(function (card) {
          var cat = card.getAttribute("data-category") || "";
          var match = selected === "all" || cat === selected;
          card.classList.toggle("is-hidden", !match);
          if (!match) {
            var vid = card.querySelector("video");
            if (vid && !vid.paused) vid.pause();
          }
        });
      });
    });
  }

  /* ---------- Live SGD / USD Pricing + Display Switch ---------- */
  var priceNodes = document.querySelectorAll("#prices [data-sgd]");
  if (priceNodes.length) {
    var FALLBACK_RATE = 0.768;
    var CACHE_KEY = "so-promo-sgd-usd";
    var MAX_AGE_MS = 24 * 60 * 60 * 1000;
    var FEEDS = [
      {
        url: "https://api.frankfurter.dev/v1/latest?base=SGD&symbols=USD",
        read: function (data) {
          return data && data.rates ? data.rates.USD : null;
        }
      },
      {
        url: "https://api.frankfurter.dev/v2/rates?base=SGD&quotes=USD",
        read: function (data) {
          return data && data[0] ? data[0].rate : null;
        }
      },
      {
        url: "https://open.er-api.com/v6/latest/SGD",
        read: function (data) {
          return data && data.result === "success" && data.rates ? data.rates.USD : null;
        }
      }
    ];

    var currentRate = FALLBACK_RATE;
    var currentMode = "SGD";

    function validRate(rate) {
      return typeof rate === "number" && isFinite(rate) && rate > 0.4 && rate < 1.2;
    }

    function renderPrices() {
      priceNodes.forEach(function (block) {
        var sgd = Number(block.getAttribute("data-sgd"));
        if (!sgd) return;
        var usd = Math.round(sgd * currentRate);
        var mainEl = block.querySelector(".rate-price");
        var subEl = block.querySelector(".usd-sub");
        if (!mainEl || !subEl) return;

        if (currentMode === "USD") {
          mainEl.textContent = "~US$" + usd;
          subEl.textContent = "(S$" + sgd + " billed in SGD)";
        } else {
          mainEl.textContent = "S$" + sgd;
          subEl.textContent = "(~US$" + usd + ")";
        }
      });
    }

    function formatNote(rate, kind) {
      var line = "1 SGD = " + rate.toFixed(2) + " USD";
      if (kind === "live") return line + " · updated every 24h";
      if (kind === "stored") return line + " · last stored rate (live feed unavailable)";
      return line + " · reference rate (live feed unavailable)";
    }

    function applyRate(rate, kind) {
      currentRate = rate;
      renderPrices();
      var note = document.getElementById("fx-note");
      if (note) note.textContent = formatNote(rate, kind);
    }

    function readCache() {
      try {
        var raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        var data = JSON.parse(raw);
        if (!data || !validRate(data.rate) || typeof data.fetchedAt !== "number") return null;
        return data;
      } catch (err) {
        return null;
      }
    }

    function writeCache(rate) {
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ rate: rate, fetchedAt: Date.now() }));
      } catch (err) {}
    }

    function fetchJson(url) {
      var controller = typeof AbortController === "function" ? new AbortController() : null;
      var timer = controller
        ? setTimeout(function () {
            controller.abort();
          }, 8000)
        : null;
      return fetch(url, controller ? { signal: controller.signal } : undefined)
        .then(function (res) {
          if (!res.ok) throw new Error("bad status");
          return res.json();
        })
        .then(function (data) {
          if (timer) clearTimeout(timer);
          return data;
        })
        .catch(function (err) {
          if (timer) clearTimeout(timer);
          throw err;
        });
    }

    function fetchLiveRate() {
      var index = 0;
      function next() {
        if (index >= FEEDS.length) return Promise.reject(new Error("no feed"));
        var feed = FEEDS[index++];
        return fetchJson(feed.url)
          .then(function (data) {
            var rate = feed.read(data);
            if (!validRate(rate)) throw new Error("bad rate");
            return rate;
          })
          .catch(function () {
            return next();
          });
      }
      return next();
    }

    var currencyButtons = document.querySelectorAll("[data-currency]");
    currencyButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentMode = btn.getAttribute("data-currency") || "SGD";
        currencyButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", String(other === btn));
        });
        renderPrices();
      });
    });

    var cached = readCache();
    if (cached && Date.now() - cached.fetchedAt < MAX_AGE_MS) {
      applyRate(cached.rate, "live");
    } else {
      fetchLiveRate()
        .then(function (rate) {
          writeCache(rate);
          applyRate(rate, "live");
        })
        .catch(function () {
          if (cached && validRate(cached.rate)) applyRate(cached.rate, "stored");
          else applyRate(FALLBACK_RATE, "fallback");
        });
    }
  }

  /* ---------- Interactive Reel Brief Builder (SO Promo) ---------- */
  var briefForm = document.getElementById("reel-brief-form");
  var briefPackage = document.getElementById("brief-package");
  var briefBusiness = document.getElementById("brief-business");
  var briefIdea = document.getElementById("brief-idea");
  var briefNotes = document.getElementById("brief-notes");
  var copyBriefBtn = document.getElementById("copy-brief-btn");
  var briefFeedback = document.getElementById("brief-feedback");

  function buildBriefData() {
    var pkg = briefPackage ? briefPackage.value : "3-Reel Bundle (S$200)";
    var biz = briefBusiness && briefBusiness.value.trim() ? briefBusiness.value.trim() : "[Your business / brand name]";
    var idea = briefIdea ? briefIdea.value : "Help me come up with an idea";
    var notes = briefNotes && briefNotes.value.trim() ? briefNotes.value.trim() : "[Describe what you'd like to highlight — and attach your photos or clips]";

    var subject =
      "SO Promo Studio — " +
      pkg +
      (briefBusiness && briefBusiness.value.trim() ? " (" + briefBusiness.value.trim() + ")" : "");
    var body =
      "Hi Junxiong,\n\n" +
      "I'd like to inquire about a promo reel from SO Promo Studio.\n\n" +
      "Package: " + pkg + "\n" +
      "Business / Brand: " + biz + "\n" +
      "Concept: " + idea + "\n" +
      "Details:\n" + notes + "\n\n" +
      "(I'll attach or share a link to my photos/clips with this email.)";

    return { subject: subject, body: body };
  }

  document.querySelectorAll("[data-select-package]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var val = btn.getAttribute("data-select-package");
      if (briefPackage && val) briefPackage.value = val;
      var contactSection = document.getElementById("contact");
      if (contactSection) contactSection.scrollIntoView({ behavior: "smooth" });
      if (briefBusiness) {
        setTimeout(function () {
          briefBusiness.focus({ preventScroll: true });
        }, 450);
      }
    });
  });

  if (briefForm) {
    briefForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = buildBriefData();
      window.location.href =
        "mailto:frosin@synapseorigin.com?subject=" +
        encodeURIComponent(data.subject) +
        "&body=" +
        encodeURIComponent(data.body);
      if (briefFeedback) {
        briefFeedback.textContent = "Opening your email app with this brief pre-filled…";
      }
    });
  }

  if (copyBriefBtn) {
    copyBriefBtn.addEventListener("click", function () {
      var data = buildBriefData();
      var full = "To: frosin@synapseorigin.com\nSubject: " + data.subject + "\n\n" + data.body;
      copyText(full)
        .then(function () {
          if (briefFeedback) {
            briefFeedback.textContent =
              "Brief copied — paste it into an email to frosin@synapseorigin.com along with your photos or clips.";
          }
        })
        .catch(function () {});
    });
  }
})();
