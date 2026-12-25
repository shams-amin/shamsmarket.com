/* Shams Market TV menu, design "charcoal".
   One global, nothing else at load time. Everything drawn comes from the `menu` argument
   (data/menu.json); change a price or a word there and call render again. */
window.ShamsTV = {
  name: 'charcoal',

  // Draw screen 1, 2 or 3 into `stage`. Idempotent.
  render: function (stage, menu, screen, opts) {
    var K = window.MenuKit;
    var esc = K.esc, txt = K.text || K.esc;
    var base = (opts && opts.base) || '';
    var labels = menu.labels || {};
    var store = menu.store || {};
    var dollar = !!(menu.settings && menu.settings.show_dollar);

    screen = Number(screen);
    if (screen !== 2 && screen !== 3) screen = 1;
    stage.dataset.screen = screen;

    function label(key) { return (labels[key] && labels[key].en) || ''; }
    function shown(sec) {
      return (sec.items || []).filter(function (it) { return !it.hidden; });
    }

    // One section, one price style: two decimals for all if any price has cents.
    function priceStyle(items) {
      var cents = items.some(function (it) { return Math.round(Number(it.price) * 100) % 100 !== 0; });
      return function (p) {
        var n = Number(p);
        return cents ? n.toFixed(2) : String(Math.round(n));
      };
    }
    // Width of the price column in em of the price size (Jost tabular figures are 0.6em wide),
    // so every Dari name in a list ends on the same edge.
    function priceWidth(items, fmt) {
      var w = 0;
      items.forEach(function (it) {
        if (it.sold_out) return;
        var s = fmt(it.price);
        var digits = s.replace(/[^0-9]/g, '').length;
        var dots = s.length - digits;
        var em = digits * 0.6 + dots * 0.32 + (dollar ? 0.6 : 0);
        if (it.unit) em += 0.22 + label(it.unit).length * 0.3;
        if (em > w) w = em;
      });
      return w ? (Math.ceil(w * 100) / 100) + 'em' : '0';
    }

    function numHTML(text) {
      return '<span class="ch-num">' + (dollar ? '$' : '') + esc(text) + '</span>';
    }
    function priceHTML(it, fmt) {
      if (it.sold_out) {
        return '<span class="ch-price ch-price--out" data-price="' + esc(it.id) + '">' + esc(label('sold_out')) + '</span>';
      }
      return '<span class="ch-price" data-price="' + esc(it.id) + '">' + numHTML(fmt(it.price)) +
        (it.unit ? '<span class="ch-unit">' + esc(label(it.unit) || it.unit) + '</span>' : '') + '</span>';
    }
    function nameHTML(it, inlineBadge) {
      return '<span class="ch-en"><span class="ch-name">' + esc(it.en) + '</span>' +
        (it.en_sub ? '<span class="ch-sub">' + esc(it.en_sub) + '</span>' : '') +
        (inlineBadge ? '<span class="ch-badge ch-badge--inline">' + esc(it.badge_en) + '</span>' : '') + '</span>' +
        '<span class="ch-fa" lang="fa-AF" dir="rtl">' + esc(it.fa) + '</span>';
    }
    // A short badge ("New") sits beside the name; a long one ("House Favorite") sits above it.
    function itemHTML(it, fmt) {
      var badge = it.badge_en || '';
      var inline = badge && badge.length <= 6;
      return '<li class="ch-item' + (it.sold_out ? ' is-out' : '') + '" data-item="' + esc(it.id) + '">' +
        (badge && !inline ? '<span class="ch-badge">' + esc(badge) + '</span>' : '') +
        '<div class="ch-line">' + nameHTML(it, inline) + priceHTML(it, fmt) + '</div>' +
        (it.short_en ? '<p class="ch-desc">' + txt(it.short_en) + '</p>' : '') +
        '</li>';
    }
    function listHTML(items, extraClass) {
      var fmt = priceStyle(items);
      return '<ul class="ch-list' + (extraClass ? ' ' + extraClass : '') + '" style="--pw:' + priceWidth(items, fmt) + '">' +
        items.map(function (it) { return itemHTML(it, fmt); }).join('') + '</ul>';
    }
    // A section with one shared description (the Afghan burgers): names stacked, the price once
    // beside a rule when all are equal and none is sold out; otherwise a price on every line.
    function groupHTML(sec, items) {
      var fmt = priceStyle(items);
      var same = items.every(function (it) { return Number(it.price) === Number(items[0].price); });
      var anyOut = items.some(function (it) { return it.sold_out; });
      var once = items.length > 1 && same && !anyOut;
      var rows = items.map(function (it) {
        return '<li class="ch-gitem' + (it.sold_out ? ' is-out' : '') + '" data-item="' + esc(it.id) + '"><div class="ch-line">' +
          nameHTML(it, false) + (once ? '' : priceHTML(it, fmt)) + '</div></li>';
      }).join('');
      var ids = items.map(function (it) { return it.id; });
      return '<ul class="ch-list" style="--pw:' + priceWidth(items, fmt) + '"><li class="ch-item ch-group' + (once ? ' ch-group--once' : '') + '">' +
        '<div class="ch-group-body"><ul class="ch-group-names">' + rows + '</ul>' +
        (once ? '<div class="ch-group-price"><span class="ch-price" data-price="' + esc(ids[0]) + '" data-price-for="' + esc(ids.join(' ')) +
          '">' + numHTML(fmt(items[0].price)) + '</span></div>' : '') + '</div>' +
        (sec.short_en ? '<p class="ch-desc">' + txt(sec.short_en) + '</p>' : '') +
        '</li></ul>';
    }
    function titlesHTML(sec, tag, cls) {
      return '<div class="ch-titles' + (cls ? ' ' + cls : '') + '"><' + tag + ' class="ch-title">' + esc(sec.en) + '</' + tag + '>' +
        '<span class="ch-title-fa" lang="fa-AF" dir="rtl">' + esc(sec.fa) + '</span></div>';
    }
    function markHTML() {
      return '<img class="ch-mark" src="' + esc(base + 'brand/wordmark.svg') + '" alt="' + esc(store.name_en || '') + '">';
    }
    function photoHTML(file, cls) {
      return '<div class="ch-photo ' + cls + '"><img src="' + esc(base + 'photos/' + file) + '" alt=""></div>';
    }
    // The phone number inside a sentence never breaks across lines.
    function keepPhone(text) {
      var t = esc(text), ph = esc(store.phone || '');
      return ph && t.indexOf(ph) >= 0 ? t.split(ph).join('<span class="ch-nb">' + ph + '</span>') : t;
    }
    function isGroup(sec) { return sec.price_all != null || !!sec.short_en; }

    var sections = (menu.sections || []).filter(function (s) { return Number(s.tv_screen) === screen; });
    var html = '';

    if (screen === 1 || screen === 2) {
      var body = '', count = 0;
      sections.forEach(function (sec, i) {
        var items = shown(sec);
        count += items.length;
        if (i > 0) body += '<div class="ch-subhead">' + titlesHTML(sec, 'h2') + '</div>';
        body += isGroup(sec) ? groupHTML(sec, items) : listHTML(items);
      });
      var first = sections[0] || { en: '', fa: '' };
      var foot = screen === 1 ? (first.note_en || '') : label('dine');
      html =
        '<div class="ch ch--s' + screen + (count > 5 ? ' ch--dense' : '') + (dollar ? ' ch--cur' : '') + '">' +
          (screen === 1 ? photoHTML('lamb-kabob-tall.jpg', 'ch-photo--lamb') : photoHTML('qabuli-palaw.jpg', 'ch-photo--qabuli')) +
          '<header class="ch-head">' + titlesHTML(first, 'h1') + markHTML() + '</header>' +
          '<div class="ch-rule"></div>' +
          '<div class="ch-col">' + body +
            (foot ? '<p class="ch-note">' + txt(foot) + '</p>' : '') +
          '</div>' +
        '</div>';
    } else {
      // Screen 3: the first section leads the left column; a one-item section named like its
      // item (Salad) follows it as a plain row; the rest (Drinks) form the right column.
      // The right column's title sits in the header, set against the right margin.
      var left = '', right = '', rightTitle = '';
      sections.forEach(function (sec, i) {
        var items = shown(sec);
        if (!items.length) return;
        var solo = items.length === 1 && items[0].en === sec.en;
        var block = isGroup(sec) ? groupHTML(sec, items)
          : listHTML(items, i === 0 || solo ? '' : (items.length > 5 ? 'ch-list--tight' : 'ch-list--snug'));
        if (i === 0 || solo) left += block;
        else if (!rightTitle) { rightTitle = titlesHTML(sec, 'h2', 'ch-titles--end'); right += block; }
        else right += '<div class="ch-subhead">' + titlesHTML(sec, 'h2') + '</div>' + block;
      });
      var lead = sections[0] || { en: '', fa: '' };
      html =
        '<div class="ch ch--s3' + (dollar ? ' ch--cur' : '') + '">' +
          '<header class="ch-head">' + titlesHTML(lead, 'h1') + rightTitle + '</header>' +
          '<div class="ch-rule"></div>' +
          '<div class="ch-col ch-col--a">' + left + '</div>' +
          '<div class="ch-col ch-col--b">' + right + '</div>' +
          '<footer class="ch-facts">' +
            '<img class="ch-logo" src="' + esc(base + 'brand/logo-full.svg') + '" alt="' + esc(store.name_en || '') + '">' +
            '<div class="ch-facts-notes">' +
              '<p class="ch-fact-strong">' + esc(label('halal')) + '</p>' +
              '<p class="ch-fact ch-fact--alone">' + esc(label('naan')) + '</p>' +
              '<p class="ch-fact-strong">' + esc(label('catering_title')) + '</p>' +
              '<p class="ch-fact">' + keepPhone(label('catering_text')) + '</p>' +
            '</div>' +
            '<div class="ch-facts-contact">' +
              '<p class="ch-web" dir="ltr">' + esc(store.website || '') + '</p>' +
              '<p class="ch-phone" dir="ltr">' + esc(store.phone || '') + '</p>' +
              '<p class="ch-fact">' + esc(label('scan')) + '</p>' +
            '</div>' +
            '<div class="ch-qr"><img src="' + esc(base + 'brand/qr-shamsmarket.svg') + '" alt=""></div>' +
          '</footer>' +
        '</div>';
    }

    stage.innerHTML = html;
  }
};
