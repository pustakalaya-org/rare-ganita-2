/* Pustakālaya: web edition. Service worker (offline reading).
 *
 * Written into the site root by tools/site_hooks.py after every `mkdocs build`; the version below is a hash
 * of the built site, so each deploy installs a new worker and replaces the old caches.
 *
 *   pages (.html)                      the copy cached since this deploy first (the caches are per deploy, so it
 *                                      is current); otherwise network first, cached copy when offline or slow
 *   search index                       cache first (per deploy); fetched only when the reader first searches.
 *                                      A page of a book gets that book's index (<book>/search.json), the
 *                                      shelf and the other pages the titles of the whole library
 *   images, styles, scripts, fonts     cache first
 *   Google Fonts, MathJax (CDN)        kept after first use, so fonts and mathematics work offline
 *   volumes kept for offline reading   the "bjp-offline" cache, filled by assets/app.js; kept across deploys
 *   videos (.mp4, .webm, ...)          from the kept volume when there is one (answering range requests, which players make),
 *                                      otherwise straight from the network
 *   linked books (assets/remote.js)    the text of a chapter from the source's API: network first; the copy kept for
 *                                      offline reading ("pk-remote-kept", kept across deploys) or read lately when
 *                                      offline or slow. Their pictures: the kept copy first, otherwise the network
 */
"use strict";

var VERSION = "f5bc52d9c9b2";
var SHELL = ["index.html", "books.html", "about.html", "install.html", "publish.html", "offline.html", "sitemap.xml", "manifest.webmanifest", "library.json", "subjects/agriculture.html", "subjects/algebra-geometry.html", "subjects/anthropology.html", "subjects/architecture.html", "subjects/arts.html", "subjects/astronomy.html", "subjects/biography.html", "subjects/chemistry.html", "subjects/childrens-books.html", "subjects/crafts.html", "subjects/earth-environment.html", "subjects/economics.html", "subjects/education.html", "subjects/engineering.html", "subjects/epics.html", "subjects/geography.html", "subjects/history-of-education.html", "subjects/history-of-science.html", "subjects/history.html", "subjects/iks-arts.html", "subjects/iks-ayurveda.html", "subjects/iks-darsana.html", "subjects/iks-ganita.html", "subjects/iks-itihasa.html", "subjects/iks-kavya.html", "subjects/iks-mind.html", "subjects/iks-polity.html", "subjects/iks-sabda.html", "subjects/iks-science.html", "subjects/iks-traditions.html", "subjects/iks-veda.html", "subjects/iks-yoga.html", "subjects/iks.html", "subjects/index.html", "subjects/indian-history.html", "subjects/indian-languages.html", "subjects/language-literature.html", "subjects/languages.html", "subjects/law-polity.html", "subjects/literature.html", "subjects/mathematics.html", "subjects/medicine.html", "subjects/metallurgy.html", "subjects/military-history.html", "subjects/music-performance.html", "subjects/philosophy-religion.html", "subjects/philosophy.html", "subjects/poetry.html", "subjects/psychology.html", "subjects/religion.html", "subjects/sacred-texts.html", "subjects/sanskrit.html", "subjects/science.html", "subjects/social-sciences.html", "subjects/society-culture.html", "subjects/trade.html", "subjects/traditional-medicine.html", "subjects/visual-arts.html", "subjects/yoga.html", "assets/app.css", "assets/app.js", "assets/extra.css", "assets/icons/apple-touch-icon.png", "assets/icons/favicon-32.png", "assets/icons/favicon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/logo.svg", "assets/icons/maskable-512.png", "assets/images/favicon.png", "assets/javascripts/bundle.d7400e89.min.js", "assets/javascripts/workers/search.2c215733.min.js", "assets/library-data.js", "assets/mathjax.js", "assets/quiz.css", "assets/quiz.js", "assets/reader.css", "assets/reader.js", "assets/remote.css", "assets/remote.js", "assets/scans.css", "assets/scans.js", "assets/slides-deck.js", "assets/slides.css", "assets/slides.js", "assets/speak.css", "assets/speak.js", "assets/stylesheets/main.ec1eaa64.min.css", "assets/stylesheets/palette.ab4e12ef.min.css", "assets/theme.css", "assets/vendor/fonts/noto-serif-devanagari-400.woff2", "assets/vendor/fonts/noto-serif-devanagari-700.woff2", "assets/vendor/fonts/noto-serif-devanagari.OFL.txt", "assets/viz-kit.js", "assets/viz.css", "assets/viz.js"];
var BOOKS = ["rare-ganita-2/lib-from-vedic-wisdom-to-mathematical-innovation-the-legacy-of-ancient-text", "rare-ganita-2/lib-1874hkernthearyabhatiyaofaryabhattaaryabhataindianmathematicianast-text", "rare-ganita-2/lib-lime-mortar-in-early-and-early-medieval-india-text", "rare-ganita-2/lib-saivasidhantavaralarukasubramaniyapillai1924-text", "rare-ganita-2/lib-siddhantarathnakaram-siddhantasekaram-text", "rare-ganita-2/lib-rbanms-2291-thiruchendikalam0000swam-text", "rare-ganita-2/lib-1908-malankara-edavaka-panchangam-text", "rare-ganita-2/lib-saiva-siddhanta-santhanachariar-text", "rare-ganita-2/lib-india-history-resource-110681-text", "rare-ganita-2/lib-india-history-resource-106908-text", "rare-ganita-2/lib-india-history-resource-93178-text", "rare-ganita-2/lib-vethoktha-siddhanta-vilakkam-text", "rare-ganita-2/lib-india-history-resource-41007-text", "rare-ganita-2/lib-rosettaproject-hin-detail-2-text", "rare-ganita-2/lib-rosettaproject-ori-detail-1-text", "rare-ganita-2/lib-rosettaproject-pan-detail-1-text", "rare-ganita-2/lib-paper-doi-10-1038-055193a0-text", "rare-ganita-2/lib-paper-doi-10-1038-092159b0-text", "rare-ganita-2/lib-bhaskarasatakamu00bhassher-text", "rare-ganita-2/lib-siddhanta-pirakasikai-1936-text", "rare-ganita-2/lib-acomparativegra02caldgoog-text", "rare-ganita-2/lib-aorientalbiogra00benggoog-text", "rare-ganita-2/lib-journalasiatics08benggoog-text", "rare-ganita-2/lib-journalasiatics40benggoog-text", "rare-ganita-2/lib-journalofasiati1011asia-0-text", "rare-ganita-2/lib-journalofasiati1112asia-8-text", "rare-ganita-2/lib-journalofasiati1213asia-0-text", "rare-ganita-2/lib-journalofasiati1213asia-3-text", "rare-ganita-2/lib-journalofasiati1415asia-0-text", "rare-ganita-2/lib-journalofasiati1416asia-0-text", "rare-ganita-2/lib-journalofasiati1416asia-4-text", "rare-ganita-2/lib-journalofasiati2910asia-1-text", "rare-ganita-2/lib-journalofasiati2910asia-3-text", "rare-ganita-2/lib-journalofasiati3111asia-1-text", "rare-ganita-2/lib-nakshatravidnyan025347mbp-text", "rare-ganita-2/lib-saiva-siddhanta-sangraham-text", "rare-ganita-2/lib-journalofasiatic1938asia-text", "rare-ganita-2/lib-in-ernet-dli-2015-112369-text", "rare-ganita-2/lib-in-ernet-dli-2015-115932-text", "rare-ganita-2/lib-in-ernet-dli-2015-263977-text", "rare-ganita-2/lib-in-ernet-dli-2015-267160-text", "rare-ganita-2/lib-in-ernet-dli-2015-272960-text", "rare-ganita-2/lib-in-ernet-dli-2015-282348-text", "rare-ganita-2/lib-in-ernet-dli-2015-289265-text", "rare-ganita-2/lib-in-ernet-dli-2015-290349-text", "rare-ganita-2/lib-in-ernet-dli-2015-291210-text", "rare-ganita-2/lib-in-ernet-dli-2015-303470-text", "rare-ganita-2/lib-in-ernet-dli-2015-303492-text", "rare-ganita-2/lib-in-ernet-dli-2015-305046-text", "rare-ganita-2/lib-in-ernet-dli-2015-307447-text", "rare-ganita-2/lib-in-ernet-dli-2015-310405-text", "rare-ganita-2/lib-in-ernet-dli-2015-312685-text", "rare-ganita-2/lib-in-ernet-dli-2015-316729-text", "rare-ganita-2/lib-in-ernet-dli-2015-321486-text", "rare-ganita-2/lib-in-ernet-dli-2015-326324-text", "rare-ganita-2/lib-in-ernet-dli-2015-326539-text", "rare-ganita-2/lib-in-ernet-dli-2015-326604-text", "rare-ganita-2/lib-in-ernet-dli-2015-326703-text", "rare-ganita-2/lib-in-ernet-dli-2015-326704-text", "rare-ganita-2/lib-in-ernet-dli-2015-326705-text", "rare-ganita-2/lib-in-ernet-dli-2015-326786-text", "rare-ganita-2/lib-in-ernet-dli-2015-332124-text", "rare-ganita-2/lib-in-ernet-dli-2015-336469-text", "rare-ganita-2/lib-in-ernet-dli-2015-337832-text", "rare-ganita-2/lib-in-ernet-dli-2015-338102-text", "rare-ganita-2/lib-in-ernet-dli-2015-338549-text", "rare-ganita-2/lib-in-ernet-dli-2015-344303-text", "rare-ganita-2/lib-in-ernet-dli-2015-344961-text", "rare-ganita-2/lib-in-ernet-dli-2015-345472-text", "rare-ganita-2/lib-in-ernet-dli-2015-362544-text", "rare-ganita-2/lib-in-ernet-dli-2015-368418-text", "rare-ganita-2/lib-in-ernet-dli-2015-405788-text", "rare-ganita-2/lib-in-ernet-dli-2015-406050-text", "rare-ganita-2/lib-in-ernet-dli-2015-406069-text", "rare-ganita-2/lib-in-ernet-dli-2015-406269-text", "rare-ganita-2/lib-in-ernet-dli-2015-409667-text", "rare-ganita-2/lib-in-ernet-dli-2015-427580-text", "rare-ganita-2/lib-in-ernet-dli-2015-485404-text", "rare-ganita-2/lib-in-ernet-dli-2015-499828-text", "rare-ganita-2/lib-in-ernet-dli-2015-499830-text", "rare-ganita-2/lib-in-ernet-dli-2015-541208-text", "rare-ganita-2/lib-in-ernet-dli-2015-541257-text", "rare-ganita-2/lib-in-ernet-dli-2015-553593-text", "rare-ganita-2/lib-in-ernet-dli-2015-553650-text", "rare-ganita-2/lib-indianliteraryye1918alla-text", "rare-ganita-2/lib-journalofasiatic1416asia-text", "rare-ganita-2/lib-journalofasiatic1716asia-text", "rare-ganita-2/lib-journalofasiatic1831asia-text", "rare-ganita-2/lib-journalofasiatic1937asia-text", "rare-ganita-2/lib-journalofasiatic1942asia-text", "rare-ganita-2/lib-journalofasiatic2369asia-text", "rare-ganita-2/lib-journalofasiatic2472asia-text", "rare-ganita-2/lib-journalofasiatic2475asia-text", "rare-ganita-2/lib-journalofasiatic2582asia-text", "rare-ganita-2/lib-journalofasiatic3111asia-text", "rare-ganita-2/lib-journalofasiatic9103asia-text", "rare-ganita-2/lib-siddhanta-lesa-sangraham-text", "rare-ganita-2/lib-siddhntairomai00bhskuoft-text", "rare-ganita-2/lib-the-leasts-of-god-202504-text", "rare-ganita-2/lib-in-ernet-dli-2015-45250-text", "rare-ganita-2/lib-in-ernet-dli-2015-70048-text", "rare-ganita-2/lib-journalofasiatic437asia-text", "rare-ganita-2/lib-journalofasiatic439asia-text", "rare-ganita-2/lib-journalofasiatic442asia-text", "rare-ganita-2/lib-journalofasiatic447asia-text", "rare-ganita-2/lib-journalofasiatic663asia-text", "rare-ganita-2/lib-laghusiddhntaka00dkgoog-text", "rare-ganita-2/lib-storiesofbuddhab00cafr-text", "rare-ganita-2/lib-20220913-20220913-0440-text", "rare-ganita-2/lib-20221112-20221112-0953-text", "rare-ganita-2/lib-dli-rmrl-000076-images-text", "rare-ganita-2/lib-dli-rmrl-4311-2-images-text", "rare-ganita-2/lib-journalofasiatic11asia-text", "rare-ganita-2/lib-pli-kerala-rare-11437-text", "rare-ganita-2/lib-pli-kerala-rare-74821-text", "rare-ganita-2/lib-dli-bengal-10689-2001-text", "rare-ganita-2/lib-dli-bengal-10689-2260-text", "rare-ganita-2/lib-dli-bengal-10689-2266-text", "rare-ganita-2/lib-dli-bengal-10689-6396-text", "rare-ganita-2/lib-dli-mal-cixiv130-1870-text", "rare-ganita-2/lib-bub-gb-ahxkvwq-1zsc-text", "rare-ganita-2/lib-ceylon-almanac-1855-text", "rare-ganita-2/lib-nakshatrachudamani-text", "rare-ganita-2/lib-dli-ministry-29289-text", "rare-ganita-2/lib-in-gov-ignca-13528-text", "rare-ganita-2/lib-in-gov-ignca-20505-text", "rare-ganita-2/lib-in-gov-ignca-20508-text", "rare-ganita-2/lib-in-gov-ignca-20572-text", "rare-ganita-2/lib-in-gov-ignca-20581-text", "rare-ganita-2/lib-in-gov-ignca-23464-text", "rare-ganita-2/lib-in-gov-ignca-23518-text", "rare-ganita-2/lib-periyapuranam-1924-text", "rare-ganita-2/lib-siddhanta-deepikai-text", "rare-ganita-2/lib-civaaptam00meyk-3-text", "rare-ganita-2/lib-cu31924022953529-text", "rare-ganita-2/lib-dli-ernet-237932-text", "rare-ganita-2/lib-dli-ernet-520721-text", "rare-ganita-2/lib-dli-rmrl-009598-text", "rare-ganita-2/lib-dli-rmrl-007674-text", "rare-ganita-2/lib-dli-rmrl-008825-text", "rare-ganita-2/lib-dli-rmrl-008947-text", "rare-ganita-2/lib-dli-rmrl-016870-text", "rare-ganita-2/lib-dli-rmrl-017562-text", "rare-ganita-2/lib-dli-rmrl-027374-text", "rare-ganita-2/lib-dli-rmrl-027807-text", "rare-ganita-2/lib-dli-rmrl-035478-text", "rare-ganita-2/lib-jstor-27900538-text", "rare-ganita-2/lib-31761121116073-text", "rare-ganita-2/lib-jainism-00thom-text", "rare-ganita-2/lib-jstor-3087587-text", "rare-ganita-2/lib-gc-sh1-1-0264-text", "rare-ganita-2/lib-jstor-592159-text", "rare-ganita-2/lib-dli-csl-8932-text", "rare-ganita-2/lib-s1id13303810-text", "rare-ganita-2/lib-s1id13303850-text", "rare-ganita-2/lib-s1id13303880-text", "rare-ganita-2/lib-gc-sh1-0445-text", "rare-ganita-2/lib-gc-sh1-0447-text", "rare-ganita-2/lib-gc-sh1-0448-text", "rare-ganita-2/lib-gc-sh1-0457-text", "rare-ganita-2/lib-gc-sh1-0474-text", "rare-ganita-2/lib-gc-sh1-0483-text", "rare-ganita-2/lib-gc-sh1-0484-text", "rare-ganita-2/lib-gc-sh1-0552-text", "rare-ganita-2/lib-ic-2557596-text", "rare-ganita-2/lib-ic-2641692-text", "rare-ganita-2/lib-ic-2685060-text", "rare-ganita-2/lib-ic-3009089-text", "rare-ganita-2/lib-ic-3070952-text", "rare-ganita-2/lib-ic-3074101-text", "rare-ganita-2/lib-ic-2311506-text", "rare-ganita-2/lib-ic-2498852-text", "rare-ganita-2/lib-ic-2498864-text", "rare-ganita-2/lib-ic-2498866-text", "rare-ganita-2/lib-ic-2498870-text", "rare-ganita-2/lib-ic-2547031-text", "rare-ganita-2/lib-ic-2547880-text", "rare-ganita-2/lib-ic-2548419-text", "rare-ganita-2/lib-ic-2549921-text", "rare-ganita-2/lib-ic-2551358-text", "rare-ganita-2/lib-ic-2551467-text", "rare-ganita-2/lib-ic-2551533-text", "rare-ganita-2/lib-ic-2552936-text", "rare-ganita-2/lib-ic-2553656-text", "rare-ganita-2/lib-ic-2554135-text", "rare-ganita-2/lib-ic-2556166-text", "rare-ganita-2/lib-ic-2557667-text", "rare-ganita-2/lib-ic-2558137-text", "rare-ganita-2/lib-ic-2558322-text", "rare-ganita-2/lib-ic-2559648-text", "rare-ganita-2/lib-ic-2562452-text", "rare-ganita-2/lib-ic-2565937-text", "rare-ganita-2/lib-ic-2566176-text", "rare-ganita-2/lib-ic-2644224-text", "rare-ganita-2/lib-ic-2666207-text", "rare-ganita-2/lib-ic-2671522-text", "rare-ganita-2/lib-ic-2671581-text", "rare-ganita-2/lib-ic-2671592-text", "rare-ganita-2/lib-ic-2671935-text", "rare-ganita-2/lib-ic-2672021-text", "rare-ganita-2/lib-ic-2672107-text", "rare-ganita-2/lib-ic-2672212-text", "rare-ganita-2/lib-ic-2672241-text", "rare-ganita-2/lib-ic-2674549-text", "rare-ganita-2/lib-ic-2675442-text", "rare-ganita-2/lib-ic-2675640-text", "rare-ganita-2/lib-ic-2675747-text", "rare-ganita-2/lib-ic-2676453-text", "rare-ganita-2/lib-ic-2676637-text", "rare-ganita-2/lib-ic-2677274-text", "rare-ganita-2/lib-ic-2677352-text", "rare-ganita-2/lib-ic-2677486-text", "rare-ganita-2/lib-ic-2722847-text", "rare-ganita-2/lib-ic-2723014-text", "rare-ganita-2/lib-ic-3004558-text", "rare-ganita-2/lib-ic-3005091-text", "rare-ganita-2/lib-ic-3009856-text", "rare-ganita-2/lib-ic-3009935-text", "rare-ganita-2/lib-ic-3012212-text", "rare-ganita-2/lib-ic-3022382-text", "rare-ganita-2/lib-ic-3023792-text", "rare-ganita-2/lib-ic-3031175-text", "rare-ganita-2/lib-ic-3034031-text", "rare-ganita-2/lib-ic-3040306-text", "rare-ganita-2/lib-ic-3045734-text", "rare-ganita-2/lib-ic-3069690-text", "rare-ganita-2/lib-ic-3069722-text", "rare-ganita-2/lib-ic-3070489-text", "rare-ganita-2/lib-ic-3070631-text", "rare-ganita-2/lib-ic-3071585-text", "rare-ganita-2/lib-ic-3073804-text", "rare-ganita-2/lib-ic-3074945-text", "rare-ganita-2/lib-ic-3075210-text", "rare-ganita-2/lib-ic-3077053-text", "rare-ganita-2/lib-ic-3079180-text", "rare-ganita-2/lib-ic-3079846-text", "rare-ganita-2/lib-ic-3081751-text", "rare-ganita-2/lib-ic-3082046-text", "rare-ganita-2/lib-ic-3082233-text", "rare-ganita-2/lib-ic-3083537-text", "rare-ganita-2/lib-ic-3084787-text", "rare-ganita-2/lib-ic-3090753-text", "rare-ganita-2/lib-ic-3090757-text", "rare-ganita-2/lib-ic-243256-text", "rare-ganita-2/lib-ic-243474-text", "rare-ganita-2/lib-b29353130-text", "rare-ganita-2/lib-ic-241624-text", "rare-ganita-2/lib-ic-237104-text", "rare-ganita-2/lib-ic-239584-text", "rare-ganita-2/lib-ic-239858-text", "rare-ganita-2/lib-ic-241215-text", "rare-ganita-2/lib-ic-241918-text", "rare-ganita-2/lib-ic-242105-text", "rare-ganita-2/lib-ic-243439-text", "rare-ganita-2/lib-ic-243481-text", "rare-ganita-2/lib-wg1172-text", "rare-ganita-2/lib-wg1177-text", "rare-ganita-2/lib-wg1202-text", "rare-ganita-2/lib-wg086-text", "rare-ganita-2/lib-wg469-text"];                           // the books' folders, longest first
var OTHER_SHELVES = [];                 // the folders of the library's other shelves inside this scope (their own workers)

var SCOPE = self.registration.scope;               // the site root, ending in "/"
var SCOPE_PATH = new URL(SCOPE).pathname;
var PRE = "bjp-";
// a site in a subfolder of its host (https://host/reserve/) names its own caches, so that two sites of one host
// never delete each other's caches when a new edition activates
var TAG = SCOPE_PATH === "/" ? "" : SCOPE_PATH.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") + "-";
var SHELL_CACHE = PRE + TAG + "shell-" + VERSION;
var PAGES_CACHE = PRE + TAG + "pages-" + VERSION;
var STATIC_CACHE = PRE + TAG + "static-" + VERSION;
var OWN_CACHE = new RegExp("^" + PRE + TAG + "(?:shell|pages|static)-");
var EXT_CACHE = PRE + "ext";                         // fonts and MathJax: versioned URLs, kept across deploys
var KEEP_CACHE = PRE + "offline";                    // volumes kept for offline reading
var MAX_PAGES = 160, MAX_STATIC = 400, MAX_EXT = 160;
var SLOW_MS = 3500;                                  // after this, a cached page is shown while the network catches up
var STATIC_RE = /\.(css|js|mjs|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest|xml|txt)$/i;
var MATHJAX = "https://cdn.jsdelivr.net/npm/mathjax@";
var REMOTE_KEPT = "pk-remote-kept";                  // linked books kept for offline reading (written by assets/remote.js)
var REMOTE_CACHE = "pk-remote-recent", MAX_REMOTE = 80;   // the chapters of linked books read lately
var REMOTE_API = /^https:\/\/(?:[a-z-]+\.(?:wikibooks|wikisource)\.org\/w\/api\.php\?|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.xhtml$)/;
var REMOTE_IMG = /^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.(?:png|jpe?g|gif|svg|webp)$)/;

/* ------------------------------------------------------------------ install and activate */
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (p) {
      var url = SCOPE + p;
      return fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then(function (res) {
        if (!res.ok) throw new Error("precache " + p + ": " + res.status);
        return cache.put(url, res);
      });
    }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return OWN_CACHE.test(k) && k.slice(-VERSION.length - 1) !== "-" + VERSION;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  var d = event.data || {};
  if (d.type === "skip-waiting") self.skipWaiting();
  else if (d.type === "version" && event.source) event.source.postMessage({ type: "version", version: VERSION });
});

/* ------------------------------------------------------------------ helpers */
function matchIn(req, names, opts) {
  var i = 0;
  function next() {
    if (i >= names.length) return Promise.resolve(undefined);
    var name = names[i++];
    return caches.open(name).then(function (c) { return c.match(req, opts); }).then(function (r) { return r || next(); });
  }
  return next();
}

function trim(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      var extra = keys.length - max, ps = [];
      for (var i = 0; i < extra; i++) ps.push(c.delete(keys[i]));
      return Promise.all(ps);
    });
  });
}

function usable(res) { return res && (res.ok || res.type === "opaque"); }

/* the address under which a page is cached: no query, "…/" stored as "…/index.html" */
function pageKey(url) {
  var p = url.pathname;
  if (p.charAt(p.length - 1) === "/") p += "index.html";
  return url.origin + p;
}

function isPage(rel) {
  return rel === "" || /\/$/.test(rel) || /\.html$/i.test(rel);
}

/* ------------------------------------------------------------------ strategies */
function pageResponse(event, req, url) {
  var key = pageKey(url);
  return caches.open(PAGES_CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) {
    return hit || pageFromNetwork(event, req, url, key);
  }, function () { return pageFromNetwork(event, req, url, key); });
}

function pageFromNetwork(event, req, url, key) {
  var cached = function () { return matchIn(key, [PAGES_CACHE, KEEP_CACHE, SHELL_CACHE], { ignoreSearch: true }); };
  var net = fetch(req);
  // the copy is stored in the background (the event is kept alive until it is written)
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type === "basic" && !res.redirected)) return null;
    var a = res.clone(), b = res.clone();
    return Promise.all([
      caches.open(PAGES_CACHE).then(function (c) { return c.put(key, a); }).then(function () { return trim(PAGES_CACHE, MAX_PAGES); }),
      // a page of a kept volume is refreshed in place
      caches.open(KEEP_CACHE).then(function (c) { return c.match(key).then(function (old) { return old ? c.put(key, b) : null; }); })
    ]);
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () {
      cached().then(function (r) { if (r) finish(r); });
    }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || fallback(req, url)); });
    });
  });
}

/* not cached and no network: a full page load goes to the offline page; a page fetched by script fails,
   so that the theme falls back to a full page load (which then lands on the offline page) */
function fallback(req, url) {
  if (req.mode === "navigate") {
    var rel = url.pathname.indexOf(SCOPE_PATH) === 0 ? url.pathname.slice(SCOPE_PATH.length) : "";
    return Response.redirect(SCOPE + "offline.html" + (rel ? "?from=" + encodeURIComponent(rel) : ""), 302);
  }
  return Response.error();
}

function cacheFirst(event, req, store, max) {
  // the site's own style sheets and scripts are linked as assets/x.css?v=<content mark>: the copy of this edition is
  // kept under the plain name (the caches are those of this edition only)
  var own = new URL(req.url).origin === self.location.origin;
  return matchIn(req, [SHELL_CACHE, STATIC_CACHE, KEEP_CACHE, EXT_CACHE], own ? { ignoreSearch: true } : undefined).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (usable(res)) {
        var copy = res.clone();
        event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); })
          .then(function () { return trim(store, max); }).catch(function () { /* ignore */ }));
      }
      return res;
    });
  });
}

function networkFirst(event, req, store) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); }).catch(function () { /* ignore */ }));
    }
    return res;
  }, function () {
    return matchIn(req, [store, SHELL_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  });
}

function staleWhileRevalidate(event, req, store) {
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!usable(res)) return null;
    return caches.open(store).then(function (c) { return c.put(req, res.clone()); });
  }).catch(function () { /* offline: a cached copy is used */ }));
  return caches.open(store).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || net.then(function (res) { return res.clone(); }, function () { return Response.error(); });
  });
}

/* the search index for the page that asks for it: its book's, or the titles of the library */
function searchIndex(event, req) {
  var page = "";
  try {
    var ref = new URL(req.referrer);
    if (ref.origin === self.location.origin && ref.pathname.indexOf(SCOPE_PATH) === 0) page = ref.pathname.slice(SCOPE_PATH.length);
  } catch (e) { page = ""; }
  var book = null;
  for (var i = 0; i < BOOKS.length; i++) {
    if (page.indexOf(BOOKS[i] + "/") === 0) { book = BOOKS[i]; break; }
  }
  var url = SCOPE + (book ? book + "/search.json" : "search/titles.json");
  return cacheFirst(event, new Request(url, { credentials: "same-origin" }), STATIC_CACHE, MAX_STATIC);
}

/* a video of a kept volume: players ask for byte ranges, which a cached whole file must answer with 206 */
var MEDIA_RE = /\.(mp4|m4v|webm|ogv)$/i;
function mediaResponse(event, req) {
  var range = req.headers.get("range");
  return matchIn(req.url, [KEEP_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (hit) {
    if (!hit) return fetch(req);
    if (!range) return hit;
    return hit.arrayBuffer().then(function (buf) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
      var start = m && m[1] !== "" ? parseInt(m[1], 10) : 0;
      var end = m && m[2] !== "" ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
        "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1)
      } });
    });
  }, function () { return fetch(req); });
}

/* the text of a chapter of a linked book: from the source when it answers in time, else the copy on this device */
function remoteText(event, req) {
  var cached = function () { return matchIn(req.url, [REMOTE_KEPT, REMOTE_CACHE], { ignoreVary: true }); };
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type !== "opaque")) return null;
    var copy = res.clone();
    return caches.open(REMOTE_CACHE).then(function (c) { return c.put(req.url, copy); }).then(function () { return trim(REMOTE_CACHE, MAX_REMOTE); });
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () { cached().then(function (r) { if (r) finish(r); }); }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || Response.error()); });
    });
  });
}

function remoteImage(event, req) {
  return matchIn(req.url, [REMOTE_KEPT], { ignoreVary: true }).then(function (hit) { return hit || fetch(req); }, function () { return fetch(req); });
}

/* ------------------------------------------------------------------ routing */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  // "Keep for offline reading" (assets/app.js) stores its own copies: pass its requests straight through
  if (req.headers.get("X-BJP-Keep")) return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
    for (var s = 0; s < OTHER_SHELVES.length; s++) if (url.pathname.indexOf(OTHER_SHELVES[s]) === 0) return;
    var rel = url.pathname.slice(SCOPE_PATH.length);
    if (rel === "sw.js" || rel.indexOf("livereload") === 0) return;
    if (isPage(rel)) { event.respondWith(pageResponse(event, req, url)); return; }
    if (rel === "search/search_index.json") { event.respondWith(searchIndex(event, req)); return; }
    if (rel.indexOf("search/") === 0) { event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC)); return; }
    if (rel === "library.json" || rel === "sitemap.xml" || rel === "manifest.webmanifest") {
      event.respondWith(networkFirst(event, req, STATIC_CACHE));
      return;
    }
    if (MEDIA_RE.test(rel)) { event.respondWith(mediaResponse(event, req)); return; }
    if (STATIC_RE.test(rel)) event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC));
    return;
  }
  if (REMOTE_API.test(req.url)) { event.respondWith(remoteText(event, req)); return; }
  if (REMOTE_IMG.test(req.url)) { event.respondWith(remoteImage(event, req)); return; }
  if (url.hostname === "fonts.googleapis.com") event.respondWith(staleWhileRevalidate(event, req, EXT_CACHE));
  else if (url.hostname === "fonts.gstatic.com" || req.url.indexOf(MATHJAX) === 0) event.respondWith(cacheFirst(event, req, EXT_CACHE, MAX_EXT));
});
