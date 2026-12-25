/* Shams Market TV menu, design "red": the storefront sign brought indoors.
   Two blocks only, red and black, with cream type. Everything on screen comes from the menu data.
   This file defines one global and does nothing else at load time. */
window.ShamsTV = {
  name: 'red',

  // Draw screen 1, 2 or 3 into `stage`. Idempotent: calling it again with new data replaces the content.
  render(stage, menu, screen, opts) {
    const K = window.MenuKit;
    const esc = K.esc, txt = K.text || K.esc;
    const base = opts && opts.base != null ? String(opts.base) : '';
    const n = [1, 2, 3].indexOf(Number(screen)) >= 0 ? Number(screen) : 1;
    const labels = (menu && menu.labels) || {};
    const store = (menu && menu.store) || {};
    const dollar = !!(menu && menu.settings && menu.settings.show_dollar);
    const lab = (k) => (labels[k] && labels[k].en) || '';
    const PHOTO = { 1: 'lamb-kabob-tall.jpg', 2: 'qabuli-palaw.jpg' };

    const visible = (sec) => (sec.items || []).filter((it) => !it.hidden);
    const hasCents = (items) => items.some((it) => Number.isFinite(Number(it.price)) && !Number.isInteger(Number(it.price)));
    // One section, one rule: if any price has cents, every price shows two decimals.
    const money = (price, two) => {
      const v = Number(price);
      if (price === null || price === undefined || price === '' || !Number.isFinite(v)) return '';
      return (dollar ? '$' : '') + (two ? v.toFixed(2) : K.formatPrice(v));
    };
    // Width of the price column in em of the price size, so every price in a section ends on one edge
    // (Oswald's tabular digits are .46em wide, the point .45em).
    const slotEm = (texts) => texts.reduce((m, t) => {
      const d = (t.match(/[0-9$]/g) || []).length, p = (t.match(/\./g) || []).length;
      return Math.max(m, d * 0.47 + p * 0.45);
    }, 0);
    const unitText = (it) => (it.unit ? ((labels[it.unit] && labels[it.unit].en) || String(it.unit)) : '');
    const soldOut = lab('sold_out') || 'Sold out';
    const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
    let dense = false; // set when a section needs the taller stacked rows, so the column closes up a little

    const head = (sec, extra) =>
      '<div class="hd"><div class="hd-en">' + esc(sec.en) + '</div>' +
      '<div class="hd-fa" lang="fa-AF" dir="rtl">' + esc(sec.fa) + '</div>' + (extra || '') + '</div>';

    // One item row. price: text for this row's price column, or null when the section shows one price for all.
    // stack: the narrow form, Dari name under the English name, used when a one-price section has to
    // show a price per item after all.
    const row = (it, price, slot, stack) => {
      const out = !!it.sold_out;
      const id = esc(it.id);
      const fa = '<span class="fa" lang="fa-AF" dir="rtl"><span class="fa-n">' + esc(it.fa) + (it.fa_sub && !out ? '&zwnj;' : '') + '</span>' +
        (it.fa_sub && !out ? '<span class="fasub">' + esc(it.fa_sub) + '</span>' : '') + '</span>';
      const tag = out
        ? '<span class="pr out" data-price="' + id + '">' + esc(soldOut) + '</span>'
        : '<span class="pr" data-price="' + id + '">' + esc(price) + '</span>';
      let h = '<div class="row' + (out ? ' is-out' : '') + (stack ? ' stack' : '') + '" data-item="' + id + '">';
      if (it.badge_en) h += '<div class="tagline"><span class="tag">' + esc(it.badge_en) + '</span></div>';
      h += '<div class="l1"><span class="nm"><span class="en">' + esc(it.en) + '</span>' +
        (it.en_sub && !out ? '<span class="ensub">' + esc(it.en_sub) + '</span>' : '') + '</span>' +
        (stack ? '' : fa) + (slot ? tag : '') + '</div>';
      if (stack) h += '<div class="l2">' + fa + '</div>';
      const unit = slot && !out ? unitText(it) : '';
      if (it.short_en || unit || (!slot && out)) {
        h += '<div class="l2">' + (it.short_en ? '<span class="ds">' + txt(it.short_en) + '</span>' : '') +
          (!slot && out ? tag : '') +
          (unit ? '<span class="unit">' + esc(unit) + '</span>' : '') + '</div>';
      }
      return h + '</div>';
    };

    const section = (sec) => {
      const items = visible(sec);
      if (!items.length) return '';
      const two = hasCents(items);
      const sid = esc(sec.id);

      // A section whose only item carries the section's own name: the title is the item.
      if (items.length === 1 && sec.price_all == null && same(items[0].en, sec.en) && !items[0].badge_en) {
        const it = items[0], out = !!it.sold_out, id = esc(it.id);
        const unit = !out ? unitText(it) : '';
        return '<div class="sec solo' + (out ? ' is-out' : '') + '" data-section="' + sid + '" data-item="' + id + '">' +
          head(sec, '<span class="hd-pr' + (out ? ' out' : '') + '" data-price="' + id + '">' +
            esc(out ? soldOut : money(it.price, two)) + '</span>') +
          ((it.short_en || it.en_sub || unit)
            ? '<div class="sd"><span class="ds">' + txt(it.short_en || it.en_sub || '') + '</span>' +
              (unit ? '<span class="unit">' + esc(unit) + '</span>' : '') + '</div>'
            : '') +
          '</div>';
      }

      // One price for the whole section (the burgers): shown once, beside the title, when every
      // item on sale costs the same. If the prices differ, each row carries its own.
      const live = items.filter((it) => !it.sold_out);
      const shared = sec.price_all != null && live.length > 0 &&
        live.every((it) => Number(it.price) === Number(live[0].price));
      let h = '<div class="sec' + (shared ? ' shared' : '') + '" data-section="' + sid + '">';
      if (shared) {
        h += head(sec, '<span class="hd-pr" data-price="' + esc(live[0].id) + '" data-price-shared="' +
          esc(live.map((it) => it.id).join(' ')) + '">' + esc(money(live[0].price, two)) + '</span>');
      } else {
        h += head(sec, '');
      }
      if (sec.short_en) h += '<div class="sd"><span class="ds">' + txt(sec.short_en) + '</span></div>';
      const texts = items.map((it) => money(it.price, two));
      const slot = !shared;
      const stack = slot && sec.price_all != null;
      if (stack) dense = true;
      h += '<div class="list" style="--slot-em:' + (slot ? slotEm(texts).toFixed(2) : '0') + '">' +
        items.map((it, i) => row(it, texts[i], slot, stack)).join('') + '</div>';
      return h + '</div>';
    };

    const secs = ((menu && menu.sections) || []).filter((s) => Number(s.tv_screen) === n);
    const logo = (file, cls) => '<img class="' + cls + '" src="' + esc(base + 'brand/' + file) + '" alt="' + esc(store.name_en || '') + '">';
    let html = '';
    // Where a column ends early, one quiet line closes it ("Dine in or take out").
    const foot = lab('dine') ? '<div class="foot">' + esc(lab('dine')) + '</div>' : '';
    const rowCount = secs.reduce((sum, s) => sum + visible(s).length, 0);

    if (n === 3) {
      // Every section but the last in the left column; the last one (drinks) above the facts block.
      const blocks = secs.map(section).filter(Boolean);
      const last = blocks.length > 1 ? blocks.pop() : '';
      html += '<div class="col col-a' + (dense ? ' dense' : '') + '">' + blocks.join('') + (dense ? '' : foot) + '</div>';
      html += '<div class="col col-b">' + last +
        '<div class="facts">' +
          '<div class="mark"><div class="qr"><img src="' + esc(base + 'brand/qr-shamsmarket.svg') + '" alt=""></div>' +
            logo('logo.svg', 'logo-s') + '</div>' +
          '<div class="info">' +
            '<div class="web" dir="ltr">' + esc(store.website || '') + '</div>' +
            '<div class="tel" dir="ltr">' + esc(store.phone || '') + '</div>' +
            '<div class="trust">' +
              '<div class="halal">' + esc(lab('halal')) + '</div>' +
              '<div class="naan">' + esc(lab('naan')) + '</div>' +
              '<div class="cater"><span class="cater-t">' + esc(lab('catering_title')) + '</span> ' +
                '<span class="cater-x">' + esc(lab('catering_text')) + '</span></div>' +
            '</div>' +
          '</div>' +
        '</div></div>';
    } else {
      html += '<div class="panel">' + logo('logo-full.svg', 'logo') +
        '<div class="shot"><img src="' + esc(base + 'photos/' + PHOTO[n]) + '" alt=""></div></div>';
      html += '<div class="field">' + secs.map(section).join('') + (rowCount <= 4 ? foot : '') + '</div>';
    }

    stage.dataset.screen = n;
    stage.dataset.design = 'red';
    stage.innerHTML = html;
    // The closing line is only for a column that ends early: where the column is full, it goes.
    const closing = stage.querySelector('.foot');
    if (closing && closing.parentNode.scrollHeight > closing.parentNode.clientHeight + 1) closing.remove();
  }
};
