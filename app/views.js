// HTML for each page, built from the deal data. Every value is escaped before it
// goes into the page, so a deal title can never break the markup.

import { CHECKED_LABEL } from './data.js';

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;
const verdictClass = (d) => (d.verdict === 'New low' ? 'new-low' : d.verdict === 'Strong price' ? 'strong' : 'routine');

export function categories(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

export function stores(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function filterDeals(deals, state) {
  const q = state.query.trim().toLowerCase();
  return deals
    .filter((d) => state.category === 'All' || d.category === state.category)
    .filter((d) => state.store === 'All' || d.store === state.store)
    .filter((d) => percentOff(d) >= state.minOff)
    .filter((d) => q === '' || `${d.title} ${d.store} ${d.category} ${d.verdict}`.toLowerCase().includes(q))
    .sort((a, b) => {
      if (state.sort === 'biggest-off') return percentOff(b) - percentOff(a);
      if (state.sort === 'biggest-save') return saved(b) - saved(a);
      if (state.sort === 'lowest-price') return a.price - b.price;
      if (state.sort === 'new-low-first') return (b.verdict === 'New low') - (a.verdict === 'New low') || percentOff(b) - percentOff(a);
      return 0;
    });
}

export function totals(deals) {
  const totalSave = deals.reduce((sum, d) => sum + saved(d), 0);
  const newLows = deals.filter((d) => d.verdict === 'New low').length;
  const best = deals.reduce((a, b) => (percentOff(b) > percentOff(a) ? b : a), deals[0]);
  return { count: deals.length, totalSave, newLows, best };
}

function card(d) {
  return `<li>
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span><span class="badge">−${percentOff(d)}%</span></div>
  <div class="card-body">
    <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
    <span class="verdict ${verdictClass(d)}">${escape(d.verdict)}</span>
  </div>
  <div class="price-row"><span class="price">${usd(d.price)}</span><span class="was"><s>${usd(d.was)}</s></span><span class="save">Save ${usd(saved(d))}</span></div>
  <div class="card-foot"><span class="checked">Checked 27 Nov 2026</span><a class="shop" href="${escape(d.url)}" target="_blank" rel="noopener">Shop at ${escape(d.store)} ↗</a></div>
</li>`;
}

export function statsBar(deals) {
  const t = totals(deals);
  return `<ul class="stats">
  <li><b>${t.count}</b><span>verified deals</span></li>
  <li><b>${usd(Math.round(t.totalSave))}</b><span>total savings vs usual prices</span></li>
  <li><b>${t.newLows}</b><span>new lowest prices tracked</span></li>
  <li><b>−${percentOff(t.best)}%</b><span>biggest cut: ${escape(t.best.title)}</span></li>
</ul>`;
}

export function toolbar(deals, state) {
  const cats = categories(deals);
  const sts = stores(deals);
  const catCounts = {};
  for (const d of deals) catCounts[d.category] = (catCounts[d.category] ?? 0) + 1;
  const opt = (v, cur, label) => `<option value="${escape(v)}"${v === cur ? ' selected' : ''}>${escape(label ?? v)}</option>`;
  return `<div class="toolbar">
  <div class="field grow"><label for="q">Search deals</label><input id="q" type="search" placeholder="Try “AirPods”, “TV” or “Dyson”…" value="${escape(state.query)}"></div>
  <div class="field"><label for="cat">Category</label><select id="cat">${opt('All', state.category, `All (${deals.length})`)}${cats.map((c) => opt(c, state.category, `${c} (${catCounts[c]})`)).join('')}</select></div>
  <div class="field"><label for="store">Store</label><select id="store">${opt('All', state.store)}${sts.map((s) => opt(s, state.store)).join('')}</select></div>
  <div class="field"><label for="off">Min. discount</label><select id="off">${[0, 25, 40, 50].map((n) => opt(String(n), String(state.minOff), n === 0 ? 'Any discount' : `${n}% off or more`)).join('')}</select></div>
  <div class="field"><label for="sort">Sort by</label><select id="sort">${opt('biggest-off', state.sort, 'Biggest % off')}${opt('new-low-first', state.sort, 'New lows first')}${opt('biggest-save', state.sort, 'Biggest $ saved')}${opt('lowest-price', state.sort, 'Lowest price')}</select></div>
</div>`;
}

export function listPage(deals, state) {
  const shown = filterDeals(deals, state);
  const rows = shown.length === 0
    ? '<p class="empty">No deal matches those filters. Try clearing the search or lowering the minimum discount.</p>'
    : `<ul class="deals">${shown.map(card).join('')}</ul>`;
  return `<h1>Black Friday deals, checked today</h1>
<p class="lede">32 deals across ${categories(deals).length} categories and ${stores(deals).length} stores.
Every price was read on Black Friday itself, 27 November 2026, and every deal carries an
honest verdict: a new low, a strong price, or a routine sale.</p>
${statsBar(deals)}
${toolbar(deals, state)}
<p class="count">Showing <b>${shown.length}</b> of ${deals.length} deals · ${escape(CHECKED_LABEL)}</p>
${rows}`;
}

export function detailPage(d) {
  return `<p><a class="back" href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top" style="padding:0"><span class="store">${escape(d.store)} · ${escape(d.category)}</span><span class="badge">−${percentOff(d)}%</span></div>
  <h1>${escape(d.title)}</h1>
  <p class="meta"><span class="verdict ${verdictClass(d)}">${escape(d.verdict)}</span><span>Checked 27 Nov 2026, 06:10 UTC</span></p>
  <div class="price-row"><span class="price">${usd(d.price)}</span><span class="was">usually <s>${usd(d.was)}</s></span><span class="save">You save ${usd(saved(d))} (${percentOff(d)}% off)</span></div>
  <p class="evidence"><strong>Is it really a deal?</strong> ${escape(d.evidence)}</p>
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off — save ${usd(saved(d))}</dd>
    <dt>Price checked</dt><dd>27 Nov 2026, 06:10 UTC (13:10 +07)</dd>
    <dt>Price read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <div class="actions">
    <a class="btn" href="${escape(d.url)}" target="_blank" rel="noopener">Shop it at ${escape(d.store)} ↗</a>
    <a class="btn ghost" href="#/">Back to all deals</a>
  </div>
</article>`;
}

export function missingPage() {
  return `<h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all 32 Black Friday deals</a>.</p>`;
}
