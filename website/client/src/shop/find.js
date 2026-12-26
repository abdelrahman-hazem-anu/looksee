// Filtering happens in the browser: the whole shop is one small list, so every choice answers at once.
import { plain as nameOf } from '../core/pictures.js';
import { SHAPES } from './fx/outline.js';

const FAMILIES = [
  ['Black', '#181616', /black|night/i], ['Grey', '#6d6b73', /smoke|gunmetal/i], ['Silver', '#d3d6da', /silver/i], ['White', '#f4f3ec', /milk|white/i],
  ['Clear', '#e2efe9', /crystal|clear/i], ['Green', '#1d6b48', /pine|mint|green/i], ['Violet', '#7f35ef', /violet|purple/i],
];
export const families = items => FAMILIES.filter(([, , test]) => items.some(p => p.colours.some(c => test.test(c.name)))).map(([name, hex]) => ({ name, hex }));
const inFamily = (p, name) => { const f = FAMILIES.find(x => x[0] === name); return !!f && p.colours.some(c => f[2].test(c.name)); };
const plain = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** The shapes that are really for sale, with how many pairs there are of each. */
export const shapesOf = items => Object.entries(SHAPES).map(([id, s]) => ({ id, name: s.name, count: items.filter(p => p.model?.shape === id).length })).filter(s => s.count);
export const MADE = { acetate: 'Acetate', metal: 'Steel wire', brow: 'Brow', mask: 'One lens' };
export const madeOf = p => p.model?.shape === 'mask' ? 'mask' : p.model?.build || 'acetate';

const list = v => (v || '').split(',').filter(Boolean);
export const readFilters = query => ({ category: query.get('category') || '', q: query.get('q') || '', who: query.get('who') || '', shape: list(query.get('shape')), made: list(query.get('made')), colour: list(query.get('colour')), size: list(query.get('size')), sale: query.get('sale') === '1', sort: query.get('sort') || '' });
export const isFiltered = f => !!(f.q || f.who || f.shape.length || f.made.length || f.colour.length || f.size.length || f.sale);

const TESTS = {
  category: (p, f) => !f.category || p.category === f.category,
  who: (p, f) => !f.who || p.audience === f.who || p.audience === 'unisex',
  shape: (p, f) => !f.shape.length || f.shape.includes(p.model?.shape),
  made: (p, f) => !f.made.length || f.made.includes(madeOf(p)),
  colour: (p, f) => !f.colour.length || f.colour.some(c => inFamily(p, c)),
  size: (p, f) => !f.size.length || p.sizes.some(s => s.stock > 0 && f.size.includes(s.size)),
  sale: (p, f) => !f.sale || p.was > p.price,
  q: (p, f) => { if (!f.q) return true; const hay = plain([p.name, p.categoryName, p.short, SHAPES[p.model?.shape]?.name, MADE[madeOf(p)], ...p.colours.map(c => c.name)].filter(Boolean).join(' ')); return plain(f.q).split(/\s+/).every(w => hay.includes(w)); },
};
/** `skip` leaves one filter out, to count what each of its choices would bring. */
export const passes = (p, f, skip) => Object.entries(TESTS).every(([k, test]) => k === skip || test(p, f));
const SORTS = { new: (a, b) => b.isNew - a.isNew || b.id - a.id, 'price-asc': (a, b) => a.price - b.price, 'price-desc': (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name) };
export const find = (items, f) => { const out = items.filter(p => passes(p, f)); return SORTS[f.sort] ? out.sort(SORTS[f.sort]) : out; };
export const countWith = (items, f, key, value) => items.filter(p => passes(p, f, key) && TESTS[key](p, { ...f, [key]: Array.isArray(f[key]) ? [value] : value })).length;

// Our own photos come in two views. Pictures an admin uploads have one.
export const drawn = file => /^\/pairs\//.test(nameOf(file) || '');
const ours = file => /^\/pairs\/[a-z0-9-]+\.webp$/.test(nameOf(file) || '') && !/-(turn|worn)\.webp(\?|$)/.test(file);
export const turnOf = file => ours(file) ? file.replace('.webp', '-turn.webp') : null;
/** "Round, steel wire": what the pair is, in two words. */
export const kindOf = p => [SHAPES[p.model?.shape]?.name, MADE[madeOf(p)]?.toLowerCase()].filter(Boolean).join(', ') || p.maker;
