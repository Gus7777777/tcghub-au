/* Price-check search for TCG Hub AU. No external libraries.
   Reads window.TCG_HUB_PRICE_CHECK { basePath, stores, games } written by the site builder. */
(function () {
  "use strict";

  var cfg = window.TCG_HUB_PRICE_CHECK;
  if (!cfg || !Array.isArray(cfg.stores)) return;

  var form = document.getElementById("pc-form");
  var results = document.getElementById("pc-results");
  var status = document.getElementById("pc-status");
  if (!form || !results) return;

  var qInput = form.querySelector('[name="q"]');
  var gameInput = form.querySelector('[name="game"]');
  var condInput = form.querySelector('[name="condition"]');
  var jpInput = form.querySelector('[name="jp"]');
  var hint = document.getElementById("pc-jp-hint");

  var GROUPS = {
    au: "Australia",
    jp_proxy: "Japan via a proxy",
    us_reference: "US shops (price reference)"
  };

  function val(el) {
    return el ? String(el.value || "").trim() : "";
  }

  function storeVisible(store, game) {
    var games = store.games || [];
    if (!game || game === "all") return true;
    if (games.indexOf("all") !== -1) return true;
    return games.indexOf(game) !== -1;
  }

  function applyCondition(query, store, condition) {
    if (!condition || condition === "any") {
      return { query: query, params: "" };
    }
    var spec = (store.conditions && store.conditions[condition]) || {};
    var suffix = spec.query_suffix || "";
    var next = query;
    if (suffix && query.toLowerCase().indexOf(suffix.trim().toLowerCase()) === -1) {
      next = (query + " " + suffix).replace(/\s+/g, " ").trim();
    }
    return { query: next, params: spec.url_params || "" };
  }

  function fillTemplate(template, query, filledUrl) {
    return template
      .split("{query}").join(encodeURIComponent(query))
      .split("{url}").join(encodeURIComponent(filledUrl || ""));
  }

  function buildUrl(store, query, condition) {
    var applied = applyCondition(query, store, condition);
    var search = fillTemplate(store.search_url_template, applied.query, "") + (applied.params || "");
    var aff = (store.affiliate_url_template || "").trim();
    if (aff) {
      return fillTemplate(aff, applied.query, search);
    }
    return search;
  }

  function pickQuery(store) {
    var english = val(qInput);
    var japanese = val(jpInput);
    if (store.use_japanese_query && japanese) return japanese;
    return english;
  }

  function groupStores(list) {
    var order = ["au", "jp_proxy", "us_reference"];
    var buckets = {};
    list.forEach(function (s) {
      var g = s.group || "au";
      if (!buckets[g]) buckets[g] = [];
      buckets[g].push(s);
    });
    return order.filter(function (g) { return buckets[g] && buckets[g].length; })
      .map(function (g) { return { id: g, label: GROUPS[g] || g, stores: buckets[g] }; });
  }

  function setStatus(text) {
    if (status) status.textContent = text || "";
  }

  function updateHint() {
    if (!hint) return;
    var game = val(gameInput);
    if (!game || game === "all") {
      hint.textContent = "Optional. For Buyee and ZenMarket, a Japanese product name usually matches more listings than English alone.";
    } else {
      hint.textContent = "Optional. For Buyee and ZenMarket, paste the Japanese product name if you have it. Leave this blank to search those shops in English.";
    }
  }

  function render() {
    var query = val(qInput);
    var game = val(gameInput) || "all";
    var condition = val(condInput) || "any";
    updateHint();

    if (!query) {
      results.innerHTML = "";
      setStatus("Enter a product name to build shop searches.");
      return;
    }

    var visible = cfg.stores.filter(function (s) { return storeVisible(s, game); });
    var groups = groupStores(visible);
    var count = visible.length;
    var html = "";

    groups.forEach(function (group) {
      html += "<h3 class=\"pc-group\">" + escapeHtml(group.label) + "</h3>";
      html += "<ul class=\"pc-results\">";
      group.stores.forEach(function (store) {
        var storeQuery = pickQuery(store);
        var url = buildUrl(store, storeQuery, condition);
        var usedJp = store.use_japanese_query && val(jpInput);
        var isAff = (store.affiliate_url_template || "").trim() !== "";
        var rel = isAff ? "nofollow sponsored noopener" : "nofollow noopener";
        html += "<li><a class=\"store\" href=\"" + escapeAttr(url) + "\" rel=\"" + rel + "\" target=\"_blank\">";
        html += "<span class=\"sname\">" + escapeHtml(store.name) + " <span class=\"visually-hidden\">(opens in a new tab)</span></span>";
        html += "<span class=\"badge\">" + escapeHtml(group.label) + "</span>";
        if (usedJp) html += "<span class=\"badge alt\">Japanese keywords</span>";
        html += "<p class=\"sblurb\">" + escapeHtml(store.blurb || "") + "</p>";
        var queryLine = store.browse_only
          ? (store.browse_label || "Browse this shop's range")
          : ("Search: " + storeQuery);
        html += "<p class=\"sblurb\">" + escapeHtml(queryLine) + "</p>";
        html += "</a></li>";
      });
      html += "</ul>";
    });

    results.innerHTML = html;
    var browseCount = visible.filter(function (s) { return s.browse_only; }).length;
    var openWhat = browseCount
      ? (browseCount === count
          ? "Each link opens that shop’s own site in a new tab."
          : "Most links open that shop’s own search; browse-only shops open a category page.")
      : "Each link opens that shop’s own search in a new tab.";
    setStatus("Opening links for “" + query + "” at " + count + " shop" + (count === 1 ? "" : "s") + ". " + openWhat + " Prices are not fetched live.");
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(s) {
    return escapeHtml(s);
  }

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    if (qInput && params.has("q")) qInput.value = params.get("q") || "";
    if (gameInput && params.has("game")) gameInput.value = params.get("game") || "all";
    if (condInput && params.has("condition")) condInput.value = params.get("condition") || "any";
    if (jpInput && params.has("jp")) jpInput.value = params.get("jp") || "";
  }

  function writeUrl() {
    var params = new URLSearchParams();
    var q = val(qInput);
    var game = val(gameInput);
    var cond = val(condInput);
    var jp = val(jpInput);
    if (q) params.set("q", q);
    if (game && game !== "all") params.set("game", game);
    if (cond && cond !== "any") params.set("condition", cond);
    if (jp) params.set("jp", jp);
    var next = window.location.pathname + (params.toString() ? "?" + params.toString() : "") + (window.location.hash || "");
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", next);
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    writeUrl();
    render();
    if (results) {
      results.focus({ preventScroll: false });
      if (results.scrollIntoView) results.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  ["change", "input"].forEach(function (evt) {
    if (gameInput) gameInput.addEventListener(evt, updateHint);
  });

  readUrl();
  updateHint();
  if (val(qInput)) render();
  else setStatus("Enter a product name to build shop searches.");
})();
