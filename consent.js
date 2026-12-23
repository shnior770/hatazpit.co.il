/* התצפית - הסכמה לעוגיות ואנליטיקה (7.12.26)
 * עקרונות:
 *  - Google Analytics (GA4) לא נטען בכלל לפני הסכמה מפורשת.
 *  - ההחלטה נשמרת ב-localStorage תחת hatazpit_cookie_consent (accepted / declined).
 *  - אפשר לשנות החלטה בכל עת: כל אלמנט עם data-cookie-settings פותח שוב את הבאנר.
 *  - דחייה/ביטול הסכמה מכבים את המדידה ומוחקים עוגיות _ga.
 *  - מכשיר פנימי (23.12.26): פתיחת ?internal=1 שומרת סימון מקומי בדפדפן, ומאותו רגע כל ביקור נשלח ל-GA
 *    עם traffic_type=internal, כך שמסנן "Internal Traffic" מחריג אותו בכל רשת. ?internal=0 מבטל. הסימון נשאר בדפדפן בלבד.
 * קובץ יחיד לכל האתר: האפליקציה (layout.tsx) ועמודי public/knowledge/*.html.
 */
(function () {
  if (window.__hatazpitConsent) return;
  window.__hatazpitConsent = true;

  var KEY = "hatazpit_cookie_consent";
  var GA_ID = "G-41P626CNSQ";
  var gaLoaded = false;
  var banner = null;

  function getChoice() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function saveChoice(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }

  var INTERNAL_KEY = "hatazpit_internal";
  function syncInternalFlag() {
    try {
      var m = location.search.match(/[?&]internal=([01])(?:&|$)/);
      if (!m) return;
      if (m[1] === "1") localStorage.setItem(INTERNAL_KEY, "1");
      else localStorage.removeItem(INTERNAL_KEY);
    } catch (e) {}
  }
  function isInternal() {
    try { return localStorage.getItem(INTERNAL_KEY) === "1"; } catch (e) { return false; }
  }

  // פיתוח מקומי (localhost או כתובת ברשת הפנימית): לא טוענים GA, כדי שבדיקות לא יזהמו את הנתונים.
  function isLocalDev() {
    var h = location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || /\.local$/.test(h) ||
      /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(h);
  }

  function loadGA() {
    if (isLocalDev()) return;
    window["ga-disable-" + GA_ID] = false;
    if (gaLoaded) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied" });
    window.gtag("js", new Date());
    var cfg = { anonymize_ip: true };
    if (isInternal()) cfg.traffic_type = "internal";
    window.gtag("config", GA_ID, cfg);
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
  }

  function disableGA() {
    window["ga-disable-" + GA_ID] = true;
    var host = location.hostname.split(".");
    var domains = ["", location.hostname];
    for (var i = 1; i < host.length - 1; i++) domains.push("." + host.slice(i).join("."));
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name === "_ga" || name.indexOf("_ga_") === 0 || name === "_gid") {
        domains.forEach(function (d) {
          document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
        });
      }
    });
  }

  function injectStyle() {
    if (document.getElementById("hz-consent-style")) return;
    var st = document.createElement("style");
    st.id = "hz-consent-style";
    st.textContent =
      ".hz-consent{position:fixed;z-index:400;right:16px;left:16px;bottom:16px;max-width:760px;margin-inline:auto;display:flex;align-items:center;gap:18px;justify-content:space-between;padding:16px 20px;border-radius:20px;background:#081915;color:#eef4f1;box-shadow:0 14px 40px rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.16);font:400 .9rem/1.6 Rubik,system-ui,sans-serif;direction:rtl;transform:translateY(24px);opacity:0;transition:transform .25s ease,opacity .25s ease}" +
      ".hz-consent.is-visible{transform:none;opacity:1}" +
      ".hz-consent p{margin:0}" +
      ".hz-consent a{color:#8be8db;text-decoration:underline}" +
      ".hz-consent-actions{display:flex;gap:10px;flex-shrink:0}" +
      ".hz-consent button{min-height:44px;padding:8px 20px;border-radius:999px;font:700 .9rem Rubik,system-ui,sans-serif;cursor:pointer;border:1px solid #8be8db;background:transparent;color:#eef4f1}" +
      ".hz-consent button:hover,.hz-consent button:focus-visible{background:rgba(139,232,219,.15)}" +
      ".hz-consent button[data-accept]{background:#2fd6c0;border-color:#2fd6c0;color:#081915}" +
      "body.hz-consent-open .back-to-top{bottom:130px}" +
      "@media(max-width:680px){.hz-consent{flex-direction:column;align-items:stretch;text-align:center;bottom:10px;right:10px;left:10px}.hz-consent-actions{justify-content:center}body.hz-consent-open .back-to-top{bottom:190px}}" +
      "@media print{.hz-consent{display:none!important}}" +
      "@media(prefers-reduced-motion:reduce){.hz-consent{transition:none}}";
    document.head.appendChild(st);
  }

  function hideBanner() {
    document.body.classList.remove("hz-consent-open");
    if (!banner) return;
    var el = banner;
    banner = null;
    el.classList.remove("is-visible");
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
  }

  function choose(v) {
    saveChoice(v);
    if (v === "accepted") loadGA(); else disableGA();
    hideBanner();
  }

  function showBanner() {
    if (banner) return;
    injectStyle();
    document.body.classList.add("hz-consent-open");
    banner = document.createElement("div");
    banner.className = "hz-consent";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "הסכמה לעוגיות");
    banner.innerHTML =
      "<p>האתר משתמש בעוגיות אנליטיקה (Google Analytics) רק אם תאשרו, כדי להבין איך משתמשים בו ולשפר אותו. אפשר לשנות את הבחירה בכל עת דרך \"הגדרות עוגיות\" בתחתית העמוד. פרטים ב<a href=\"/privacy\">מדיניות הפרטיות</a>.</p>" +
      "<div class=\"hz-consent-actions\"><button type=\"button\" data-decline>דוחה</button><button type=\"button\" data-accept>מאשר/ת</button></div>";
    document.body.appendChild(banner);
    banner.querySelector("[data-accept]").addEventListener("click", function () { choose("accepted"); });
    banner.querySelector("[data-decline]").addEventListener("click", function () { choose("declined"); });
    void banner.offsetHeight;
    requestAnimationFrame(function () { if (banner) banner.classList.add("is-visible"); });
  }

  function init() {
    syncInternalFlag();
    var c = getChoice();
    if (c === "accepted") loadGA();
    else if (c === "declined") disableGA();
    else showBanner();
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.hasAttribute && t.hasAttribute("data-cookie-settings")) { e.preventDefault(); showBanner(); return; }
      t = t.parentNode;
    }
  });

  // לחיצות במאמרים (17.12.26): אלמנט עם data-track שולח article_cta_click עם שם המאמר והכפתור, בלי תוכן אישי.
  // נשלח רק אם GA נטען (כלומר אחרי הסכמה).
  document.addEventListener("click", function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.getAttribute && t.getAttribute("data-track")) {
        if (typeof window.gtag === "function" && !window["ga-disable-" + GA_ID]) {
          var m = location.pathname.match(/\/knowledge\/([^\/]+?)(?:\.html)?$/);
          window.gtag("event", "article_cta_click", { article: m ? m[1] : location.pathname, cta: t.getAttribute("data-track"), transport_type: "beacon" });
        }
        return;
      }
      t = t.parentNode;
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
