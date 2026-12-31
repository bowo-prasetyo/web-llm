// The light / dark theme, set before the page first shows (index.html loads
// this in <head>, as a plain script), so it never flashes the other one.
// A file of its own because the page's policy allows no inline scripts.
(function () {
  var KEY = "webllm-theme";
  var BG = { dark: "#0f0f0f", light: "#f6f4ef" }; // --bg of each theme
  var query = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
  function pref() {
    try { var v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "system"; }
    catch (e) { return "system"; }
  }
  function resolved(p) {
    return p === "system" ? (query && query.matches ? "light" : "dark") : p;
  }
  function apply() {
    var theme = resolved(pref());
    document.documentElement.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", BG[theme]);
    return theme;
  }
  window.appTheme = {
    pref: pref,
    current: function () { return resolved(pref()); },
    set: function (p) {
      try {
        if (p === "light" || p === "dark") localStorage.setItem(KEY, p);
        else localStorage.removeItem(KEY);
      } catch (e) {}
      return apply();
    },
  };
  if (query) {
    var onChange = function () { if (pref() === "system") apply(); };
    if (query.addEventListener) query.addEventListener("change", onChange);
    else if (query.addListener) query.addListener(onChange);
  }
  apply();
})();
