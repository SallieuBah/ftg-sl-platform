// Small fallbacks so the site runs on older phone browsers
// (older Android WebView / Chrome, Samsung Internet, iOS 14.5+).
// The build step converts the code's syntax; these add the missing functions.

if (!Array.prototype.flat) {
  Object.defineProperty(Array.prototype, "flat", {
    configurable: true, writable: true,
    value: function flat(depth) {
      var d = depth === undefined ? 1 : Number(depth);
      return Array.prototype.reduce.call(this, function (acc, v) {
        return acc.concat(Array.isArray(v) && d > 0 ? v.flat(d - 1) : [v]);
      }, []);
    },
  });
}
if (!Array.prototype.flatMap) {
  Object.defineProperty(Array.prototype, "flatMap", {
    configurable: true, writable: true,
    value: function flatMap(fn, thisArg) { return Array.prototype.map.call(this, fn, thisArg).flat(1); },
  });
}
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, "at", {
    configurable: true, writable: true,
    value: function at(i) { var n = Math.trunc(i) || 0; if (n < 0) n += this.length; return n < 0 || n >= this.length ? undefined : this[n]; },
  });
}
if (!Object.fromEntries) {
  Object.fromEntries = function (entries) {
    var o = {};
    Array.from(entries).forEach(function (e) { o[e[0]] = e[1]; });
    return o;
  };
}
if (typeof window !== "undefined" && window.CSS && !window.CSS.escape) {
  window.CSS.escape = function (s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, function (c) { return "\\" + c; }); };
}
if (typeof window !== "undefined" && !window.IntersectionObserver) {
  // Without it, just show everything immediately.
  window.IntersectionObserver = function (cb) {
    this.observe = function (el) { cb([{ isIntersecting: true, target: el }]); };
    this.unobserve = function () {};
    this.disconnect = function () {};
  };
}
