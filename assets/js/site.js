(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Sign CA side tab: slides away while scrolling, back in after 2s idle.
  var tab = $(".side-cta"), idle;
  window.addEventListener("scroll", function () {
    tab.classList.add("away");
    clearTimeout(idle);
    idle = setTimeout(function () { tab.classList.remove("away"); }, 2000);
  }, { passive: true });

  // Navigation bar: fades and collapses to a hamburger once the page scrolls.
  (function () {
    var nav = $("#nav"), burger = $("#hamburger"), menu = $("#navmenu"), waiting = false;
    var dark = $$("#hero, #highlights, #upside, #airlift, #clean, footer");
    function setMenu(open) {
      menu.classList.toggle("open", open); burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    function onScroll() {
      waiting = false;
      var down = window.scrollY > 40, was = nav.classList.contains("scrolled");
      nav.classList.toggle("scrolled", down);
      if (was && !down) setMenu(false);
      // The dimmed logo turns green over light sections so it stays visible.
      nav.classList.toggle("on-light", !dark.some(function (s) { var r = s.getBoundingClientRect(); return r.top <= 34 && r.bottom > 34; }));
    }
    window.addEventListener("scroll", function () { if (!waiting) { waiting = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    burger.addEventListener("click", function (e) { e.stopPropagation(); setMenu(!menu.classList.contains("open")); });
    $$("a", menu).forEach(function (l) { l.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("click", function (e) { if (!menu.contains(e.target)) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); burger.focus(); } });
  })();

  // Hero parallax.
  var heroSection = $("#hero"), heroImg = $("#hero-img"), ticking = false;
  function updateParallax() {
    var rect = heroSection.getBoundingClientRect();
    if (rect.bottom > 0) heroImg.style.transform = "translateY(" + (Math.max(0, -rect.top) * 0.35) + "px)";
    ticking = false;
  }
  if (!reduce) window.addEventListener("scroll", function () { if (!ticking) { requestAnimationFrame(updateParallax); ticking = true; } }, { passive: true });

  // Panels: scroll parallax (.pan-px travels, .pan-img zooms on hover).
  (function () {
    var PX = 0.12, items = [];
    $$(".pan").forEach(function (el) {
      var bg = el.style.backgroundImage;
      if (!bg) return;
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      Array.prototype.forEach.call(el.children, function (c) {
        if (getComputedStyle(c).position === "static") c.style.position = "relative";
        if (!c.style.zIndex) c.style.zIndex = "1";
      });
      var px = document.createElement("div"), img = document.createElement("div");
      px.className = "pan-px"; img.className = "pan-img";
      img.style.backgroundImage = bg;
      img.style.backgroundPosition = el.style.backgroundPosition || "50% 50%";
      px.appendChild(img); el.insertBefore(px, el.firstChild);
      el.classList.add("has-px");
      items.push({ el: el, px: px, k: parseFloat(el.dataset.px) || PX });
    });
    if (reduce || !items.length) return;
    var vh = window.innerHeight, tick = false;
    function update() {
      tick = false;
      items.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2);
        p = Math.max(-1, Math.min(1, p));
        it.px.style.transform = "translate3d(0," + (-p * it.k * r.height).toFixed(1) + "px,0)";
      });
    }
    function req() { if (!tick) { tick = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", function () { vh = window.innerHeight; req(); });
    update();
  })();

  // Infinite gallery: clone each track once at runtime for a seamless loop.
  if (!reduce) $$(".mq-track").forEach(function (track) {
    Array.prototype.slice.call(track.children).forEach(function (item) {
      var c = item.cloneNode(true);
      c.setAttribute("aria-hidden", "true"); c.tabIndex = -1;
      track.appendChild(c);
    });
  });

  // Each row drifts on its own. Hovering steers it: the left half runs the photos left, the right
  // half runs them right, faster toward the edges. Drag, swipe and trackpad side-scroll also work.
  if (!reduce) $$(".mq-row").forEach(function (row) {
    var track = $(".mq-track", row), base = row.dataset.dir === "right" ? -50 : 50;
    var pos = 0, v = base, loop = 1, want = null, held = false, focused = false, down = null, moved = false, last = 0, raf = 0;
    function measure() { loop = (track.scrollWidth + 10) / 2; }
    function draw() { pos = ((pos % loop) + loop) % loop; track.style.transform = "translate3d(" + -pos + "px,0,0)"; }
    function tick(t) {
      var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (!held) {
        var goal = focused || lb.classList.contains("show") ? 0 : want === null ? base : want;
        v += (goal - v) * Math.min(1, dt * 4);
        pos += v * dt; draw();
      }
      raf = requestAnimationFrame(tick);
    }
    function steer(e) {
      if (e.pointerType === "touch") return;
      focused = false;
      var r = row.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, side = x < 0 ? -1 : 1;
      want = side * (110 + 330 * Math.abs(x));
      row.classList.toggle("go-left", side < 0); row.classList.toggle("go-right", side > 0);
    }
    row.addEventListener("pointerenter", steer);
    row.addEventListener("pointerleave", function () { want = null; });
    row.addEventListener("pointerdown", function (e) { if (e.button) return; moved = false; down = { x: e.clientX, pos: pos, lx: e.clientX, lt: e.timeStamp }; });
    row.addEventListener("pointermove", function (e) {
      steer(e);
      if (!down) return;
      var dx = e.clientX - down.x;
      if (!held && Math.abs(dx) > 6) { held = moved = true; row.setPointerCapture(e.pointerId); }
      if (!held) return;
      var dt = (e.timeStamp - down.lt) / 1000;
      if (dt > 0) v = Math.max(-1800, Math.min(1800, -(e.clientX - down.lx) / dt));
      down.lx = e.clientX; down.lt = e.timeStamp;
      pos = down.pos - dx; draw();
    });
    function release() { down = null; held = false; }
    window.addEventListener("pointerup", release); window.addEventListener("pointercancel", release);
    row.addEventListener("dragstart", function (e) { e.preventDefault(); });
    row.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    row.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); pos += e.deltaX; draw();
    }, { passive: false });
    // Tabbing through the photos: hold still and bring the focused one into view.
    var tabbed = false;
    document.addEventListener("keydown", function (e) { tabbed = e.key === "Tab"; });
    document.addEventListener("pointerdown", function () { tabbed = false; });
    row.addEventListener("focusin", function (e) {
      if (!tabbed) return;
      focused = true; row.scrollLeft = 0;
      pos = e.target.offsetLeft - track.offsetLeft - (row.clientWidth - e.target.offsetWidth) / 2; draw();
    });
    row.addEventListener("focusout", function () { focused = false; });
    window.addEventListener("resize", measure); window.addEventListener("load", measure);
    measure(); draw();
    new IntersectionObserver(function (en) {
      cancelAnimationFrame(raf);
      if (en[0].isIntersecting) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }, { rootMargin: "100px" }).observe(row);
  });

  // Property snapshots: line the two tables up by row label. The La Quinta has no
  // Meeting Space row, so its next row takes up that height.
  function alignProps() {
    var cards = $$(".prop");
    var rows = cards.map(function (c) { return $$("tr", c); });
    rows.forEach(function (l) { l.forEach(function (r) { r.style.height = ""; }); });
    if (Math.abs(cards[0].offsetTop - cards[1].offsetTop) > 2) return;
    var key = function (r) { return r.cells[0].textContent; }, carry = 0;
    rows[0].forEach(function (a) {
      var b = rows[1].filter(function (r) { return key(r) === key(a); })[0];
      if (!b) { carry += a.offsetHeight; return; }
      var h = Math.max(a.offsetHeight + carry, b.offsetHeight);
      a.style.height = (h - carry) + "px"; b.style.height = h + "px"; carry = 0;
    });
  }
  alignProps();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignProps);
  window.addEventListener("load", alignProps);
  var alignT; window.addEventListener("resize", function () { clearTimeout(alignT); alignT = setTimeout(alignProps, 120); });

  // Lightbox.
  var lb = $("#lb"), lbImg = $("img", lb), lbCap = $(".lb-cap", lb), lbFrom = null;
  function closeLb() { if (!lb.classList.contains("show")) return; lb.classList.remove("show"); if (lbFrom) lbFrom.focus({ preventScroll: true }); }
  $$("[data-lb]").forEach(function (el) {
    el.addEventListener("click", function () {
      var im = $("img", el), bg = /url\(["']?(.*?)["']?\)/.exec(el.style.backgroundImage || "");
      lbImg.src = im ? im.src : (bg ? bg[1] : ""); lbImg.alt = el.dataset.cap || ""; lbCap.textContent = el.dataset.cap || "";
      lb.classList.add("show"); lbFrom = el; $(".lb-close", lb).focus({ preventScroll: true });
    });
    if (el.tagName !== "BUTTON") el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); }
    });
  });
  lb.addEventListener("click", closeLb);

  // Airlift callouts <-> copy: hover, focus or tap a callout to light up its phrase, and vice versa.
  (function () {
    var btns = $$("#air-callouts .figure"), marks = $$("#air-copy mark"), pinned = null;
    function show(k) {
      btns.forEach(function (b) { b.classList.toggle("on", b.dataset.k === k); });
      marks.forEach(function (m) { m.classList.toggle("on", m.dataset.k === k); });
    }
    btns.concat(marks).forEach(function (el) {
      el.addEventListener("mouseenter", function () { show(el.dataset.k); });
      el.addEventListener("mouseleave", function () { show(pinned); });
      el.addEventListener("focus", function () { show(el.dataset.k); });
      el.addEventListener("blur", function () { show(pinned); });
      el.addEventListener("click", function () { pinned = pinned === el.dataset.k ? null : el.dataset.k; show(pinned); });
    });
  })();

  // Location bullets + cards: hover highlights the pair, click pops the card out to center screen.
  (function () {
    var items = $$("#location-callouts li"), cards = $$("#location-cards .loc-card");
    var stage = $("#loc-popout-stage"), backdrop = $("#loc-popout-backdrop"), open = null;
    function select(i) {
      items.concat(cards).forEach(function (n) { n.classList.toggle("active", i !== null && n.dataset.index === String(i)); });
    }
    function place(r) { ["top", "left", "width", "height"].forEach(function (k) { stage.style[k] = r[k] + "px"; }); }
    function openPop(i) {
      var card = cards[i], photo = $(".loc-photo", card), logo = $(".loc-logo", card), desc = $(".loc-card-desc", card);
      stage.style.transition = "none";
      stage.innerHTML = '<button class="po-close" aria-label="Close">&times;</button><div class="po-media"></div>' +
        '<div class="po-body"><div class="po-head"><div><div class="po-title"></div><div class="po-dist"></div></div></div><p class="po-blurb"></p></div>';
      var ph = photo.cloneNode(); ph.className = ""; $(".po-media", stage).appendChild(ph);
      var lg = logo.cloneNode(true); lg.className = "loc-logo"; $(".po-head", stage).insertBefore(lg, $(".po-head", stage).firstChild);
      $(".po-title", stage).textContent = $(".loc-card-title", card).textContent;
      $(".po-dist", stage).textContent = desc.dataset.po || desc.textContent;
      $(".po-blurb", stage).textContent = $(".loc-blurb", card).textContent;
      stage.setAttribute("role", "dialog"); stage.setAttribute("aria-modal", "true");
      stage.setAttribute("aria-label", $(".loc-card-title", card).textContent);
      place(card.getBoundingClientRect());
      stage.classList.add("show");
      void stage.offsetHeight;
      stage.style.transition = "";
      var W = window.innerWidth, H = window.innerHeight, small = W <= 760;
      var w = small ? W - 32 : Math.min(W * 0.62, 760), h = Math.min(H * 0.86, small ? 640 : 660);
      place({ top: (H - h) / 2, left: (W - w) / 2, width: w, height: h });
      backdrop.classList.add("show");
      open = i; select(i);
      $(".po-close", stage).focus({ preventScroll: true });
    }
    function closePop() {
      if (open === null) return;
      var card = cards[open];
      place(card.getBoundingClientRect());
      backdrop.classList.remove("show"); stage.classList.remove("show");
      select(null); open = null;
      setTimeout(function () { if (open === null) stage.innerHTML = ""; }, 520);
    }
    items.concat(cards).forEach(function (n) {
      var i = parseInt(n.dataset.index, 10);
      n.addEventListener("mouseenter", function () { if (open === null) select(i); });
      n.addEventListener("mouseleave", function () { if (open === null) select(null); });
      n.addEventListener("click", function () { if (open === i) closePop(); else openPop(i); });
      n.tabIndex = 0;
      if (n.tagName === "LI") n.setAttribute("role", "button");
      n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); n.click(); } });
    });
    backdrop.addEventListener("click", closePop);
    stage.addEventListener("click", function (e) { if (e.target.closest(".po-close")) closePop(); });
    window.addEventListener("scroll", closePop, { passive: true });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closePop(); closeLb(); } });
  })();

  // ---------- Interactive map (OpenFreeMap "Positron", recolored) ----------
  var C = { land: "#c5cec3", tint: "#b8c5b9", water: "#6d8b87", road: "#f4f6f1", minor: "#e1e8df", pine: "#064847", green: "#537258", sage: "#8FB792" };
  // Coordinates: OpenStreetMap
  var P = {
    lq: [-106.81516, 40.44825], hi: [-106.81489, 40.44726], hotels: [-106.8150, 40.4478],
    downtown: [-106.8333, 40.4862], resort: [-106.8045, 40.4573],
    sbs: [-106.8663, 40.5163], hdn: [-107.2177, 40.4812], den: [-104.6737, 39.8561]
  };
  function recolor(style) {
    style.layers = style.layers.filter(function (l) {
      return l.type !== "symbol" && l.id !== "ne2_shaded" && !/^boundary|rail|casing|building/.test(l.id);
    });
    style.layers.forEach(function (l) {
      var p = l.paint = l.paint || {}, id = l.id;
      if (id === "background") p["background-color"] = C.land;
      else if (id === "water") p["fill-color"] = C.water;
      else if (id === "waterway") { p["line-color"] = C.water; p["line-width"] = ["interpolate", ["linear"], ["zoom"], 8, .6, 12, 1.2, 16, 4]; }
      else if (id === "park") { p["fill-color"] = C.tint; p["fill-opacity"] = .35; }
      else if (id === "landcover_wood") p["fill-color"] = C.tint;
      else if (id === "landuse_residential") { p["fill-color"] = C.tint; p["fill-opacity"] = .75; }
      else if (/glacier|ice_shelf/.test(id)) p["fill-color"] = C.land;
      else if (/motorway|major/.test(id)) p["line-color"] = C.road;
      else if (/minor|path/.test(id)) p["line-color"] = C.minor;
      else if (/aeroway/.test(id)) p[l.type + "-color"] = C.water;
      else if (/road/.test(id)) p[l.type + "-color"] = C.land;
    });
    // Ski lifts, dashed as on the printed location map
    style.sources.lifts = { type: "geojson", data: window.STEAMBOAT_LIFTS };
    style.layers.push({ id: "lifts", type: "line", source: "lifts", minzoom: 11, paint: { "line-color": "#7f9289", "line-width": 1.3, "line-dasharray": [5, 3] } });
    return style;
  }
  function line(a, b) { return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [a, b] } }; }
  function fc(f) { return { type: "FeatureCollection", features: f }; }
  function mid(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  function initMap() {
    var el = $("#hotel-map"), shell = $("#osm-shell");
    function fail() {
      el.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#064847;font-size:13px;padding:24px;text-align:center">The interactive map needs an internet connection to load.</div>';
    }
    if (!window.maplibregl) return fail();
    fetch("https://tiles.openfreemap.org/styles/positron").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (style) {
      var small = function () { return el.clientWidth < 700; };
      function home() {
        return small()
          ? { bounds: [[-106.8440, 40.4405], [-106.7945, 40.4935]], padding: { top: 130, bottom: 110, left: 8, right: 8 } }
          : { bounds: [[-106.8500, 40.4395], [-106.7950, 40.4915]], padding: { top: 96, bottom: 74, left: Math.max(20, Math.min(170, el.clientWidth - 1000)), right: 20 } };
      }
      var map = new maplibregl.Map({
        container: el, style: recolor(style), bounds: home().bounds, fitBoundsOptions: { padding: home().padding },
        scrollZoom: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
        cooperativeGestures: window.matchMedia("(pointer:coarse)").matches,
        attributionControl: false, minZoom: 6
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      map.addControl(new maplibregl.AttributionControl({
        compact: true
      }), "bottom-right");

      // What the visitor last zoomed to; the next click on the map returns to the full view.
      var focused = null;
      function focus(x) {
        focused = x; el.classList.toggle("focused", !!x);
        map.doubleClickZoom[x ? "disable" : "enable"]();
      }
      map.on("click", function (e) { if (focused && !e.originalEvent.target.closest(".box")) goHome(); });

      function marker(cls, html, at, z, anchor, offset) {
        var d = document.createElement("div"); d.className = cls; d.innerHTML = html;
        if (z) d.style.zIndex = z;
        return new maplibregl.Marker({ element: d, anchor: anchor || "center", offset: offset || [0, 0] }).setLngLat(at).addTo(map);
      }
      // A callout stays pinned to its point; the box sits at an offset, joined by a leader line.
      function callout(o) {
        var off = small() ? o.sm : o.lg;
        var m = marker("mk", '<div class="mk-in"><svg class="lead-line"><line x1="0" y1="0" x2="' + off[0] + '" y2="' + off[1] + '" stroke="' + C.pine + '" stroke-width="2.6"/></svg>' +
          o.point + '<button class="box ' + o.cls + '" style="left:' + off[0] + 'px;top:' + off[1] + 'px" aria-label="' + o.label + '">' + o.html + '</button></div>', o.at, o.z);
        $(".box", m.getElement()).addEventListener("click", function () {
          if (focused === o) return goHome();
          active(null); focus(o); map.flyTo({ center: o.at, zoom: o.zoom });
        });
        return { o: o, m: m };
      }
      var star = function (fill) {
        return '<svg class="star" viewBox="0 0 40 40"><path d="M20 1.5l5.6 12.3 13.4 1.5-10 9 2.8 13.2L20 30.8 8.2 37.5 11 24.3l-10-9 13.4-1.5z" fill="' + fill + '" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/></svg>';
      };
      var calls = [
        callout({ at: P.downtown, lg: [235, -88], sm: [92, -58], cls: "box-text", label: "Zoom to downtown Steamboat", point: '<i class="dot"></i>', html: "Downtown Steamboat", zoom: 14.6, z: 3 }),
        callout({ at: P.resort, lg: [72, -112], sm: [-8, -92], cls: "box-resort", label: "Zoom to the Steamboat Resort base area", point: '<i class="dot"></i>', html: '<img src="assets/logos/resort-green.svg" alt=""><span>Resort Base Area</span>', zoom: 14.8, z: 3 }),
        callout({ at: P.lq, lg: [-268, -76], sm: [-128, -52], cls: "box-hotel box-lq", label: "Zoom to the La Quinta Inn Steamboat Springs", point: star(C.pine), html: '<span><img src="assets/logos/laquinta-beige.svg" alt=""></span>', zoom: 16.4, z: 5 }),
        callout({ at: P.hi, lg: [-268, 44], sm: [-128, 26], cls: "box-hotel box-hi", label: "Zoom to the Holiday Inn Steamboat Springs", point: star(C.sage), html: '<span><img src="assets/logos/holiday-inn-beige.svg" alt=""></span>', zoom: 16.4, z: 6 })
      ];
      marker("pill", "2.5 MILES", mid(P.hotels, P.downtown, .5), 2);
      marker("pill", "~1 MILE", mid(P.hotels, P.resort, .5), 2);
      var shield = '<img src="assets/logos/US_40.svg" alt="U.S. Highway 40">';
      marker("shield shield-nw", shield, [-106.8463, 40.4926], 1);
      marker("shield", shield, [-106.8263, 40.4752], 1);

      function addLines() {
        map.addSource("dist", { type: "geojson", data: fc([line(P.hotels, P.downtown), line(P.hotels, P.resort)]) });
        map.addLayer({ id: "dist", type: "line", source: "dist", paint: { "line-color": C.green, "line-width": 3, "line-dasharray": [2.4, 1.6] } });
        map.addSource("air", { type: "geojson", data: fc([]) });
        map.addLayer({ id: "air", type: "line", source: "air", paint: { "line-color": C.pine, "line-width": 3, "line-dasharray": [2.4, 1.6] } });
      }
      map.on("load", addLines);
      // Start the credit line collapsed on phones so it does not cover the map buttons.
      map.once("idle", function () { var a = $(".maplibregl-ctrl-attrib", el); if (small() && a) { a.classList.remove("maplibregl-compact-show"); a.removeAttribute("open"); } });

      // Airport tags fly out to the airport and back.
      var AIR = { sbs: "Steamboat Springs Airport (SBS)", hdn: "Yampa Valley Regional Airport (HDN)", den: "Denver International Airport (DEN)" };
      var pin = null, tags = $$(".map-tag", shell);
      function active(k) {
        tags.forEach(function (t) { t.classList.toggle("on", t.dataset.air === k); t.setAttribute("aria-pressed", t.dataset.air === k); });
        if (pin) { pin.remove(); pin = null; }
        var s = map.getSource("air"); if (s) s.setData(fc(k ? [line(P.hotels, P[k])] : []));
        if (k) pin = marker("air-pin", "<i></i><span>" + AIR[k] + "</span>", P[k], 8, "top", [0, -10]);
      }
      function goHome() { active(null); focus(null); var h = home(); map.fitBounds(h.bounds, { padding: h.padding }); }
      tags.forEach(function (t) {
        t.addEventListener("click", function () {
          if (t.classList.contains("on")) return goHome();
          var k = t.dataset.air; active(k); focus(k);
          var b = new maplibregl.LngLatBounds(P.hotels, P.hotels).extend(P[k]);
          map.fitBounds(b, { padding: small() ? { top: 170, bottom: 130, left: 80, right: 80 } : { top: 190, bottom: k === "sbs" ? 215 : 150, left: 190, right: 190 }, maxZoom: 12.4 });
        });
      });
      $("#reset-map").addEventListener("click", goHome);

      // Scale bar + hide close-in callouts when zoomed out.
      var bar = $("#scale-bar"), lab = $("#scale-label"), MI = 1609.344, STEPS = [.1, .25, .5, 1, 2, 5, 10, 25, 50, 100];
      function sync() {
        var z = map.getZoom(), mpp = 78271.517 * Math.cos(map.getCenter().lat * Math.PI / 180) / Math.pow(2, z);
        var max = small() ? 150 : 270, d = STEPS[0];
        STEPS.forEach(function (s) { if (s * MI / mpp <= max) d = s; });
        bar.style.width = (d * MI / mpp) + "px"; lab.textContent = d + (d === 1 ? " MILE" : " MILES");
        el.classList.toggle("far", z < 11.4);
      }
      map.on("move", sync); sync();

      var was = small();
      window.addEventListener("resize", function () {
        setTimeout(function () {
          if (small() !== was) {
            was = small();
            calls.forEach(function (c) {
              var o = was ? c.o.sm : c.o.lg, n = c.m.getElement(), l = $("line", n), b = $(".box", n);
              l.setAttribute("x2", o[0]); l.setAttribute("y2", o[1]); b.style.left = o[0] + "px"; b.style.top = o[1] + "px";
            });
          }
          if (!focused) map.fitBounds(home().bounds, { padding: home().padding, animate: false });
        }, 150);
      });
      window.__map = map;
    }).catch(fail);
  }
  if ("IntersectionObserver" in window) {
    var mo = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { mo.disconnect(); initMap(); } }, { rootMargin: "900px 0px" });
    mo.observe($("#osm-shell"));
  } else initMap();

  // Scroll-reveal: scale + fade content in as it enters the viewport.
  (function () {
    var SEL = ".h2, .eyebrow, .lead, .cta-buttons, .cta-section .section-h2, .cta-body, .cta-btns, #overview-photo, .prop, .glass-label, .panel, .side-photo, .market-chart, .callout-list, .loc-card, .location-map, .map-shell, .hstat, .figure, .footer-grid";
    var els = $$(SEL).filter(function (el) { return !el.closest("#hero"); });
    if (!els.length || reduce || !("IntersectionObserver" in window)) return;
    var STAGGER = { "prop-grid": 1, "location-cards": 1, "hstats": 1, "figures": 1 };
    els.forEach(function (el) {
      el.classList.add("reveal");
      var p = el.parentElement;
      if (p && p.className.split(" ").some(function (c) { return STAGGER[c]; })) {
        el.style.transitionDelay = (Array.prototype.indexOf.call(p.children, el) * 70) + "ms";
      }
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = en.target; t.classList.add("in"); io.unobserve(t);
        // Hand the element back to its own hover transitions once it has settled.
        // The regional map keeps its class a little longer so its route can finish drawing.
        setTimeout(function () { t.style.transitionDelay = ""; t.classList.remove("reveal", "in"); }, t.classList.contains("location-map") ? 3200 : 1400);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  })();
})();
