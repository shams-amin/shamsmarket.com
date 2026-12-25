/* Shams Market TV, direction "paper".
   One global, nothing else at load time. See BRIEF.md section 5 for the contract.
   Written in plain ES5 so that an old TV browser can run it. */
window.ShamsTV = {
  name: 'paper',

  // Design decisions that are not menu data: which photograph sits on which screen and how it is cropped.
  photos: {
    1: { file: 'kabob-platter.jpg', pos: '42% 22%', zoom: 1.08 },
    2: { file: 'qabuli-palaw.jpg', pos: '63% 60%', zoom: 1 }
  },

  // Draw screen 1, 2 or 3 into `stage`. Idempotent: calling it again with new data replaces the content.
  // menu: the object from data/menu.json.  opts.base: URL prefix of the folder that holds photos/, brand/
  // and designs/ ('../../' in tv.html; different in the live player).
  render: function (stage, menu, screen, opts) {
    var K = window.MenuKit;
    var esc = K.esc, txt = K.text || K.esc;
    var base = (opts && opts.base) || '';
    var L = menu.labels || {};
    var store = menu.store || {};
    var showDollar = !!(menu.settings && menu.settings.show_dollar);
    var DIGIT = 36; // px: one tabular figure at the price size (Jost 600, 58 px), rounded up
    screen = Number(screen) || 1;

    function label(key) { return (L[key] && L[key].en) || ''; }
    function visible(sec) {
      var out = [], items = sec.items || [], i;
      for (i = 0; i < items.length; i++) if (!items[i].hidden) out.push(items[i]);
      return out;
    }
    function priceOf(sec, it) { return it.price != null ? it.price : sec.price_all; }
    function anyOut(sec) {
      var items = visible(sec), i;
      for (i = 0; i < items.length; i++) if (items[i].sold_out) return true;
      return false;
    }
    // One price format per section: two decimals on all of them if any price has cents.
    function formatter(sec) {
      var items = visible(sec), cents = false, i, p;
      for (i = 0; i < items.length; i++) {
        p = Number(priceOf(sec, items[i]));
        if (isFinite(p) && Math.round(p * 100) % 100 !== 0) cents = true;
      }
      return function (price) {
        var n = Number(price);
        if (!isFinite(n)) return '';
        return cents ? n.toFixed(2) : K.formatPrice(n);
      };
    }
    // Width of the price column, from the longest price in the section, so every price ends on one edge
    // and every Dari name ends on one edge beside it.
    function priceWidth(sec) {
      var fmt = formatter(sec), items = visible(sec), ch = 2, i, s, w;
      for (i = 0; i < items.length; i++) {
        s = fmt(priceOf(sec, items[i]));
        w = s.replace(/[^0-9]/g, '').length + (s.indexOf('.') >= 0 ? 0.62 : 0) + (showDollar ? 0.6 : 0);
        if (w > ch) ch = w;
      }
      return Math.ceil(ch * DIGIT);
    }
    // settings.show_dollar: a small raised dollar sign in front of the figures
    function money(s) { return (showDollar ? '<span class="pp-cur">$</span>' : '') + esc(s); }
    function fa(text, cls) {
      return '<span class="' + cls + '" lang="fa-AF" dir="rtl">' + esc(text || '') + '</span>';
    }
    function priceCell(sec, it, fmt) {
      if (it.sold_out) {
        return '<span class="pp-price pp-soldout" data-price="' + esc(it.id) + '">' + esc(label('sold_out')) + '</span>';
      }
      return '<span class="pp-price" data-price="' + esc(it.id) + '">' + money(fmt(priceOf(sec, it))) + '</span>';
    }
    // A row: [badges] / English name ... Dari name, price / description ... unit
    function row(sec, it, fmt, o) {
      var withDesc = o.desc && it.short_en;
      var badge = it.badge_en || it.badge_fa;
      var h = '<li class="pp-row' + (it.sold_out ? ' is-out' : '') + (badge ? ' has-badge' : '') +
        '" data-item="' + esc(it.id) + '">';
      if (badge) {
        h += '<div class="pp-kick">' +
          (it.badge_en ? '<span class="pp-badge">' + esc(it.badge_en) + '</span>' : '<span></span>') +
          (it.badge_fa ? fa(it.badge_fa, 'pp-badge-fa') : '') + '</div>';
      }
      h += '<div class="pp-l1"><span class="pp-en">' + esc(it.en) + '</span>';
      // The English qualifier is shown only where there is no description to carry it (drinks).
      if (it.en_sub && !withDesc) h += '<span class="pp-sub">' + esc(it.en_sub) + '</span>';
      h += '<span class="pp-fa" lang="fa-AF" dir="rtl"><span class="pp-fa-name">' + esc(it.fa || '') + (it.fa_sub ? '&zwnj;' : '') + '</span>' +
        (it.fa_sub ? '<span class="pp-fa-sub">' + esc(it.fa_sub) + '</span>' : '') + '</span>';
      if (o.price !== false) h += priceCell(sec, it, fmt);
      h += '</div>';
      var unit = it.unit && !it.sold_out && o.price !== false ? (label(it.unit) || it.unit) : '';
      if (withDesc || unit) {
        h += '<div class="pp-l2"><span class="pp-desc">' + txt(withDesc ? it.short_en : '') + '</span>' +
          (unit ? '<span class="pp-unit">' + esc(unit) + '</span>' : '') + '</div>';
      }
      return h + '</li>';
    }
    function list(sec, o) {
      var fmt = formatter(sec), items = visible(sec), h, i;
      h = '<ul class="pp-list' + (o.cls ? ' ' + o.cls : '') + '" style="--pp-pw:' + priceWidth(sec) + 'px">';
      for (i = 0; i < items.length; i++) h += row(sec, items[i], fmt, o);
      return h + '</ul>';
    }
    function heading(sec) {
      return '<h2 class="pp-h2"><span class="pp-h2-en">' + esc(sec.en) + '</span>' + fa(sec.fa, 'pp-h2-fa') + '</h2>';
    }
    // Keep the phone number on one line wherever it appears inside a sentence.
    function withPhone(text) {
      var t = esc(text || ''), p = esc(store.phone || '');
      return p && t.indexOf(p) >= 0 ? t.split(p).join('<span class="pp-nw">' + p + '</span>') : t;
    }

    var sections = [], all = menu.sections || [], i;
    for (i = 0; i < all.length; i++) {
      if (Number(all[i].tv_screen) === screen && !all[i].hidden && visible(all[i]).length) sections.push(all[i]);
    }
    var lead = sections[0];

    // ---- the black band: section title in English and Dari, the logo at the far end
    var html = '<header class="pp-band">';
    if (lead) {
      html += '<h1 class="pp-title"><span class="pp-title-en">' + esc(lead.en) + '</span>' +
        fa(lead.fa, 'pp-title-fa') + '</h1>';
    }
    html += '<img class="pp-logo" src="' + esc(base) + 'brand/logo-full.svg" alt="' + esc(store.name_en || '') + '"></header>';

    if (screen === 3) {
      // ---- screen 3: the lead section and the store facts on the left, the other sections on the right
      html += '<main class="pp-body pp-two"><section class="pp-col pp-col-a">';
      if (lead) {
        var items = visible(lead), fmt = formatter(lead), same = items.length > 1 && !anyOut(lead), ids = [];
        for (i = 0; i < items.length; i++) {
          ids.push(items[i].id);
          if (Number(priceOf(lead, items[i])) !== Number(priceOf(lead, items[0]))) same = false;
        }
        if (lead.short_en) html += '<p class="pp-desc pp-lead">' + txt(lead.short_en) + '</p>';
        if (same) {
          // one price for the whole group, shown once beside the names
          html += '<div class="pp-group">' + list(lead, { desc: false, price: false, cls: 'pp-plain' }) +
            '<div class="pp-shared"><span class="pp-price" data-price="' + esc(ids[0]) +
            '" data-price-for="' + esc(ids.join(' ')) + '">' + money(fmt(priceOf(lead, items[0]))) + '</span></div></div>';
        } else {
          html += list(lead, { desc: !lead.short_en, cls: 'pp-plain' });
        }
      }
      html += '<div class="pp-facts"><div class="pp-facts-top"><div class="pp-facts-text">' +
        '<p class="pp-web">' + esc(store.website || '') + '</p>' +
        '<p class="pp-phone">' + esc(store.phone || '') + '</p>' +
        (label('naan') ? '<p class="pp-fact pp-naan">' + esc(label('naan')) + '</p>' : '') +
        (label('halal') ? '<p class="pp-label pp-halal">' + esc(label('halal')) + '</p>' : '') +
        '</div><div class="pp-qrbox"><img class="pp-qr" src="' + esc(base) + 'brand/qr-shamsmarket.svg" alt="' + esc(store.website || '') + '"></div></div>';
      if (label('catering_title') || label('catering_text')) {
        // run-in head: the label and the sentence share the paragraph
        html += '<p class="pp-fact pp-cater">' +
          (label('catering_title') ? '<span class="pp-label">' + esc(label('catering_title')) + '</span> ' : '') +
          withPhone(label('catering_text')) + '</p>';
      }
      html += '</div></section><section class="pp-col pp-col-b">';
      for (i = 1; i < sections.length; i++) {
        var sec = sections[i], its = visible(sec), f = formatter(sec);
        var one = its.length === 1 && its[0].en === sec.en ? its[0] : null;
        html += '<div class="pp-sec' + (one ? ' pp-sec-solo' : '') + '">';
        if (one) {
          // a section with a single item of the same name: the title line is the item
          html += '<div class="pp-solo' + (one.sold_out ? ' is-out' : '') + '" data-item="' + esc(one.id) +
            '" style="--pp-pw:' + priceWidth(sec) + 'px"><div class="pp-l1">' + heading(sec) + priceCell(sec, one, f) + '</div>' +
            (one.short_en ? '<p class="pp-desc">' + txt(one.short_en) + '</p>' : '') + '</div>';
        } else {
          html += heading(sec) + list(sec, { desc: its.length <= 2, cls: 'pp-plain' });
        }
        html += '</div>';
      }
      html += '</section></main>';
    } else {
      // ---- screens 1 and 2: the list on paper, one photograph flush to the screen edge
      var ph = this.photos[screen];
      html += '<main class="pp-body pp-feature' + (screen === 2 ? ' pp-mirror' : '') + '"><div class="pp-col pp-col-list">';
      for (i = 0; i < sections.length; i++) {
        if (i > 0) html += heading(sections[i]);
        html += list(sections[i], { desc: true, cls: 'pp-full' });
      }
      html += '</div>';
      if (ph) {
        html += '<figure class="pp-photo"><img src="' + esc(base) + 'photos/' + esc(ph.file) + '" alt="" style="object-position:' +
          esc(ph.pos) + ';transform:scale(' + Number(ph.zoom || 1) + ');transform-origin:' + esc(ph.pos) + '"></figure>';
      }
      html += '</main>';
    }

    stage.dataset.screen = screen;
    stage.innerHTML = html;
  }
};
