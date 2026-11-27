// Bargain Friday: a deal finder that runs entirely from static files.
//
//   #/            the deal board, with search, category / store / discount filters and sorting
//   #/deal/<id>   one deal, with its prices, verdict and store link
//
// The board state lives in the URL hash, so a filtered view is shareable and the
// back button works. window.__shotReady is false while a page renders and true
// once it is on screen, so a screenshot script knows when to capture.

import { deals } from './data.js';
import { detailPage, listPage, missingPage } from './views.js';

const app = document.getElementById('app');

const SORTS = ['biggest-off', 'new-low-first', 'biggest-save', 'lowest-price'];

function defaultState() {
  return { query: '', category: 'All', store: 'All', minOff: 0, sort: 'biggest-off' };
}

function readState() {
  const state = defaultState();
  const params = new URLSearchParams(location.hash.replace(/^#\/\?/, ''));
  if (params.has('q')) state.query = params.get('q');
  if (params.has('cat')) state.category = params.get('cat');
  if (params.has('store')) state.store = params.get('store');
  if (params.has('off')) state.minOff = Number(params.get('off')) || 0;
  // An unknown sort in a shared link falls back to the default instead of
  // silently showing the deals in their file order.
  if (params.has('sort') && SORTS.includes(params.get('sort'))) state.sort = params.get('sort');
  return state;
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.category !== 'All') params.set('cat', state.category);
  if (state.store !== 'All') params.set('store', state.store);
  if (state.minOff) params.set('off', String(state.minOff));
  if (state.sort !== 'biggest-off') params.set('sort', state.sort);
  const query = params.toString();
  history.replaceState(null, '', query ? `#/?${query}` : '#/');
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Deal not found'} | Bargain Friday`;
    app.innerHTML = found ? detailPage(found) : missingPage();
  } else {
    const state = readState();
    document.title = 'Bargain Friday — Real Black Friday Deals, Checked Today';
    app.innerHTML = listPage(deals, state);
    const search = app.querySelector('#q');
    const cat = app.querySelector('#cat');
    const store = app.querySelector('#store');
    const off = app.querySelector('#off');
    const sort = app.querySelector('#sort');
    const rerender = () => {
      state.query = search.value;
      state.category = cat.value;
      state.store = store.value;
      state.minOff = Number(off.value);
      state.sort = sort.value;
      writeState(state);
      render();
      const again = app.querySelector('#q');
      if (again) {
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      }
    };
    search.addEventListener('input', rerender);
    cat.addEventListener('change', rerender);
    store.addEventListener('change', rerender);
    off.addEventListener('change', rerender);
    sort.addEventListener('change', rerender);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
