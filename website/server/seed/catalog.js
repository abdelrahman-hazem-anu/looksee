// Everything Looksee sells. The server reads this once, when it builds a new database.
// After that the admin pages are the place to change products, prices and stock.
// Every pair is described by its measures. The 3D model, the drawings and the photos are all made from these numbers.

const widths = ['Narrow', 'Medium', 'Wide'], strengths = ['+1.0', '+1.5', '+2.0', '+2.5', '+3.0'];
export const sizeOrder = [...widths, ...strengths];

export const categories = [
  { slug: 'everyday', name: 'Everyday', blurb: 'For clear lenses, or your own prescription.', sort: 1 },
  { slug: 'sun', name: 'Sun', blurb: 'Dark, tinted, or violet.', sort: 2 },
  { slug: 'readers', name: 'Readers', blurb: 'Ready to use, for the small print.', sort: 3 },
];

// The colours a frame can have. `body` is the acetate, `metal` the wires and hinges, `lens` the glass that comes with it.
const TONES = {
  Black: ['#141214', { body: 'black' }], Milk: ['#efeee6', { body: 'milk' }], Pine: ['#10402f', { body: 'pine' }], Crystal: ['#e2efe9', { body: 'crystal' }], Smoke: ['#55535a', { body: 'smoke' }],
  Mint: ['#8ff0bf', { body: 'mint' }], Violet: ['#7f35ef', { body: 'violet' }], 'Night tortoise': ['#2b3a30', { body: 'tortoise' }],
  Silver: ['#d3d6da', { body: 'black', metal: 'silver' }], Gunmetal: ['#54565c', { body: 'black', metal: 'gunmetal' }], 'Black steel': ['#1d1b1e', { body: 'black', metal: 'black' }],
};
const MADE = { acetate: ['Acetate, cut from one block', 'Five-barrel, steel'], metal: ['Stainless steel wire', 'Three-barrel, steel'], brow: ['Acetate brow, steel rims', 'Five-barrel, steel'], mask: ['One lens in a nylon rim', 'Hidden, steel'] };
const GLASS = { clear: 'Clear, no strength', violet: 'Violet, cuts 72% of the light', smoke: 'Smoke, cuts 85% of the light', green: 'Green, cuts 84% of the light', black: 'Black, cuts 90% of the light', fade: 'Smoke at the top, clear at the bottom', mint: 'Pale mint, for the look of it', reader: 'Clear, with the strength you choose' };

// The lists are written in rough numbers. This spreads them, so only a few sizes run low.
let row = 0; const shelf = n => { row++; return n > 1 ? n * 2 + row % 3 : [2, 0, 5, 3, 6][row % 5]; };

/** `frame` holds the measures in millimetres. `tones` lists the colours with their stock, and the lens when it is not the usual one. */
function pair({ frame, lens = 'clear', tones, weight, ...rest }) {
  const readers = rest.category === 'readers', mask = frame.shape === 'mask', build = mask ? 'mask' : frame.build || 'acetate', sizes = readers ? strengths : widths;
  const looks = Object.fromEntries(tones.map(([name, , glass]) => [name, { ...TONES[name][1], lens: glass || lens }])), file = i => i ? `${rest.slug}-${tones[i][0].toLowerCase().replace(/\s+/g, '-')}` : rest.slug;
  const wide = mask ? frame.a : Math.round(2 * frame.a + frame.gap + 2 * (frame.end ?? (build === 'metal' ? 5.5 : 7.5)));
  return {
    was: null, featured: false, audience: 'unisex', maker: 'Looksee',
    ...rest,
    specs: [{ label: 'Made of', value: MADE[build][0] }, { label: 'Lens', value: GLASS[readers ? 'reader' : lens] }, { label: 'Hinge', value: MADE[build][1] }, { label: 'Weight', value: `${weight} g` }],
    model: { ...frame, wide, looks },
    images: tones.flatMap(([name], i) => [
      { file: `/pairs/${file(i)}.webp`, alt: `${rest.name} in ${name.toLowerCase()}, from the front`, role: 'main', colour: name },
      { file: `/pairs/${file(i)}-turn.webp`, alt: `${rest.name} in ${name.toLowerCase()}, half turned`, role: 'alt', colour: name },
      ...(i ? [] : [{ file: `/pairs/${rest.slug}-worn.webp`, alt: `${rest.name} worn by a glossy dark grey head`, role: 'detail', colour: name }]),
    ]),
    colours: tones.map(([name, stock]) => ({ name, hex: TONES[name][0], sizes: sizes.map((size, i) => [size, shelf(stock[i])]) })),
  };
}

export const products = [
  // ------------------------------------------------------------------ Everyday
  pair({
    slug: 'moon', name: 'Moon', category: 'everyday', price: 2450, weight: 31,
    short: 'Two full circles and nothing to argue about.',
    description: 'A thick round frame with a keyhole bridge, so the weight sits on the sides of your nose and not on top of it. The rims are the same all the way round, which is harder to cut than it looks.',
    frame: { shape: 'round', a: 47, b: 47, gap: 22, rim: 4.5, low: .94, end: 7, thick: 4.8, arm: 10.5, bridgeY: .36, bridge: 7, key: true },
    tones: [['Black', [4, 7, 3]], ['Night tortoise', [2, 5, 2]], ['Crystal', [1, 4, 1]]], featured: true, popularity: 10, addedDaysAgo: 160,
  }),
  pair({
    slug: 'hoop', name: 'Hoop', category: 'everyday', price: 2100, weight: 16,
    short: 'A line of steel round each eye. Sixteen grams.',
    description: 'As little frame as a lens can hang in. The wire is bent from one length and closed under the hinge, and the nose pads move, so it can be fitted to any nose.',
    frame: { shape: 'round', build: 'metal', a: 48, b: 48, gap: 21, rim: 1, arch: 3.2 },
    tones: [['Silver', [3, 6, 4]], ['Black steel', [3, 5, 2]]], featured: true, popularity: 8, addedDaysAgo: 120,
  }),
  pair({
    slug: 'noon', name: 'Noon', category: 'everyday', price: 2350, weight: 27,
    short: 'The shape people buy when they cannot decide.',
    description: 'Flatter on top than a circle and narrower at the bottom, so it follows the brow and stays off the cheeks. It has been in every decade since the thirties and never looked late.',
    frame: { shape: 'panto', a: 48, b: 43, gap: 21, rim: 3.8, arm: 9.5, bridgeY: .40, key: true, bridge: 6.4 },
    tones: [['Smoke', [3, 6, 4]], ['Black', [4, 7, 5]], ['Mint', [2, 3, 1]]], featured: true, popularity: 9, addedDaysAgo: 96,
  }),
  pair({
    slug: 'brook', name: 'Brook', category: 'everyday', price: 2200, was: 2600, weight: 17,
    short: 'Noon, after a diet.',
    description: 'The same quiet shape drawn in steel wire. Acetate tips keep it from sliding when you look down.',
    frame: { shape: 'panto', build: 'metal', a: 48, b: 42, gap: 21, rim: 1.05 },
    tones: [['Gunmetal', [3, 5, 3]], ['Silver', [1, 4, 2]]], popularity: 6, addedDaysAgo: 210,
  }),
  pair({
    slug: 'boom', name: 'Boom', category: 'everyday', price: 2900, weight: 44,
    short: 'You will hear these before you see them.',
    description: 'Almost six millimetres of black acetate with square shoulders and wide arms. For people who want their glasses to walk into the room first.',
    frame: { shape: 'square', a: 52, b: 43, gap: 18, rim: 6.2, low: .8, thick: 6, corner: 6.6, end: 8.5, arm: 16, bridge: 10, bridgeY: .34 },
    tones: [['Black', [2, 6, 6]], ['Milk', [1, 3, 2]]], featured: true, popularity: 8, addedDaysAgo: 18,
  }),
  pair({
    slug: 'groove', name: 'Groove', category: 'everyday', price: 2250, weight: 26,
    short: 'Low, straight and a little serious.',
    description: 'A slim frame that ends just under the eyebrow, with a keyhole bridge to keep it from looking like office equipment.',
    frame: { shape: 'slim', a: 53, b: 34, gap: 18, rim: 3.6, arm: 9.5, bridgeY: .36, bridge: 5.6, key: true },
    tones: [['Night tortoise', [3, 5, 4]], ['Black', [2, 6, 3]]], popularity: 5, addedDaysAgo: 260,
  }),
  pair({
    slug: 'smooth', name: 'Smooth', category: 'everyday', price: 2400, weight: 28,
    short: 'Clear all the way through.',
    description: 'Soft squares in crystal acetate, tumbled in wood chips for three days until there is not one sharp edge left. It takes on the colour of whatever you wear.',
    frame: { shape: 'square', a: 50, b: 41, gap: 20, rim: 3.8, arm: 10, bridgeY: .34, bridge: 7 },
    tones: [['Crystal', [3, 7, 4]], ['Smoke', [2, 5, 3]], ['Pine', [1, 3, 2]]], featured: true, popularity: 7, addedDaysAgo: 74,
  }),
  pair({
    slug: 'roof', name: 'Roof', category: 'everyday', price: 2700, weight: 25,
    short: 'Shelter on top, open below.',
    description: 'A heavy brow in acetate, and under it only a thin steel rim. It gives a face without strong eyebrows a pair of them.',
    frame: { shape: 'panto', build: 'brow', a: 50, b: 41, gap: 21, rim: 4.9, corner: 5.4, end: 7.5, bridge: 2, arch: 2.6, bridgeY: .34, cut: .02, hingeY: .56, arm: 11 },
    tones: [['Black', [3, 6, 4]], ['Night tortoise', [2, 4, 2]]], popularity: 7, addedDaysAgo: 140,
  }),
  pair({
    slug: 'booth', name: 'Booth', category: 'everyday', price: 2550, was: 2950, weight: 30,
    short: 'Seventies glasses for a photo booth.',
    description: 'Wide at the top, soft at the bottom, and see-through grey. It looks best slightly too large, so take one width up if you are between two.',
    frame: { shape: 'navigator', a: 54, b: 45, gap: 17, rim: 3.6, arm: 10, bridgeY: .52, bridge: 6, hingeY: .60 },
    tones: [['Smoke', [2, 4, 5]], ['Crystal', [1, 4, 3]]], popularity: 5, addedDaysAgo: 188,
  }),
  pair({
    slug: 'cocoon', name: 'Cocoon', category: 'everyday', price: 2300, weight: 18,
    short: 'Six sides, very little steel.',
    description: 'A hexagon with its corners taken off. From across the table it reads as round, and up close it does not.',
    frame: { shape: 'hexagon', build: 'metal', a: 50, b: 44, gap: 20, rim: 1.05, hingeY: .12 },
    tones: [['Silver', [3, 5, 3]], ['Black steel', [2, 5, 2]]], featured: true, popularity: 7, addedDaysAgo: 9,
  }),
  pair({
    slug: 'igloo', name: 'Igloo', category: 'everyday', price: 2650, weight: 33,
    short: 'Blocks of ice, cut to fit.',
    description: 'Crystal acetate with flat facets instead of curves. Light gets caught in the corners, so it changes when you turn your head.',
    frame: { shape: 'hexagon', a: 49, b: 43, gap: 20, rim: 4.8, thick: 5, arm: 11, bridgeY: .30, bridge: 7.5, hingeY: .46 },
    tones: [['Crystal', [2, 5, 3]], ['Mint', [1, 3, 1]]], popularity: 6, addedDaysAgo: 30,
  }),
  pair({
    slug: 'swoop', name: 'Swoop', category: 'everyday', audience: 'women', price: 2500, weight: 27,
    short: 'Goes up at the ends, and so does your mood.',
    description: 'A cat eye with the lift kept in the acetate and out of the lens, so you look through a calm shape and wear a sharp one.',
    frame: { shape: 'cat', a: 52, b: 40, gap: 18, rim: 4.4, low: .7, corner: 5, lift: 2.4, end: 7.5, arm: 11, bridgeY: .30, bridge: 6.4, hingeY: .70 },
    tones: [['Black', [5, 7, 2]], ['Violet', [1, 3, 1]], ['Pine', [2, 4, 1]]], featured: true, popularity: 8, addedDaysAgo: 52,
  }),
  pair({
    slug: 'tattoo', name: 'Tattoo', category: 'everyday', audience: 'women', price: 2350, weight: 15,
    short: 'One thin line that stays where you put it.',
    description: 'Cat eye wire, fifteen grams, drawn on the face like a line of ink. The pads can be set for a low bridge.',
    frame: { shape: 'cat', build: 'metal', a: 52, b: 39, gap: 18, rim: 1.1, hingeY: .56 },
    tones: [['Black steel', [4, 6, 1]], ['Silver', [2, 4, 1]]], popularity: 5, addedDaysAgo: 231,
  }),
  pair({
    slug: 'spoon', name: 'Spoon', category: 'everyday', price: 2050, weight: 22,
    short: 'Small ovals. Yes, they are back.',
    description: 'A low oval you can look over as well as through. Good for faces that disappear behind larger frames.',
    frame: { shape: 'oval', a: 48, b: 32, gap: 20, rim: 3.7, arm: 8.5, bridgeY: .26, bridge: 6, hingeY: .30 },
    tones: [['Black', [3, 4, 1]], ['Milk', [2, 3, 1]]], popularity: 4, addedDaysAgo: 22,
  }),
  // ------------------------------------------------------------------ Sun
  pair({
    slug: 'lookout', name: 'Lookout', category: 'sun', price: 3900, weight: 29, lens: 'violet',
    short: 'One lens, no middle, nothing in the way.',
    description: 'A single violet lens that wraps from temple to temple in a thin nylon rim. It was drawn for cycling into the evening sun, and works as well from a balcony.',
    frame: { shape: 'mask', a: 142, b: 52, gap: 0, wire: 'body', arm: 9, temple: 132 },
    tones: [['Black', [2, 6, 4]], ['Milk', [1, 4, 2], 'black']], featured: true, popularity: 9, addedDaysAgo: 6,
  }),
  pair({
    slug: 'voodoo', name: 'Voodoo', category: 'sun', audience: 'women', price: 3100, weight: 41, lens: 'violet',
    short: 'Two Os more than anyone else.',
    description: 'A heavy cat eye with violet lenses, cut from an eight millimetre block so the corners can stand up properly. People will ask.',
    frame: { shape: 'cat', a: 54, b: 41, gap: 17, rim: 6, low: .74, thick: 5.8, corner: 6.4, lift: 4, end: 8.5, arm: 15, bridgeY: .28, bridge: 8, hingeY: .72 },
    tones: [['Black', [4, 7, 2]], ['Milk', [1, 3, 1], 'black']], featured: true, popularity: 9, addedDaysAgo: 40,
  }),
  pair({
    slug: 'typhoon', name: 'Typhoon', category: 'sun', price: 2950, weight: 24, lens: 'violet',
    short: 'A pilot shape with weather in the lens.',
    description: 'Drop-shaped lenses under a double bar, as pilots have worn since open cockpits. The lens is large on purpose: light comes in from below too.',
    frame: { shape: 'aviator', build: 'metal', a: 57, b: 49, gap: 15, rim: 1.1, bar: true, arch: 1.4, bridgeY: .42, hingeY: .52 },
    tones: [['Silver', [2, 7, 5]], ['Black steel', [2, 5, 4], 'black']], featured: true, popularity: 9, addedDaysAgo: 88,
  }),
  pair({
    slug: 'monsoon', name: 'Monsoon', category: 'sun', price: 2850, was: 3300, weight: 25, lens: 'green',
    short: 'Typhoon with its shoulders squared.',
    description: 'A squarer pilot frame with green lenses, the tint that leaves colours closest to how they are.',
    frame: { shape: 'navigator', build: 'metal', a: 56, b: 47, gap: 16, rim: 1.15, bar: true, arch: 1.2, bridgeY: .46, hingeY: .54 },
    tones: [['Gunmetal', [1, 5, 5]], ['Silver', [1, 4, 3], 'smoke']], popularity: 6, addedDaysAgo: 175,
  }),
  pair({
    slug: 'cool', name: 'Cool', category: 'sun', price: 2750, weight: 39, lens: 'black',
    short: 'It is in the name.',
    description: 'Thick arms, square front, black lenses. Nothing about it is new, which is why it works.',
    frame: { shape: 'square', a: 53, b: 41, gap: 18, rim: 4.9, low: .72, thick: 5.2, corner: 6, end: 8, arm: 16, bridge: 8.5, bridgeY: .36 },
    tones: [['Black', [4, 9, 7]], ['Night tortoise', [2, 5, 3], 'green']], featured: true, popularity: 10, addedDaysAgo: 300,
  }),
  pair({
    slug: 'afternoon', name: 'Afternoon', category: 'sun', price: 2600, weight: 32, lens: 'fade',
    short: 'Dark sky, clear pavement.',
    description: 'The lens is smoke at the top and fades to clear, so you can read a menu without taking them off.',
    frame: { shape: 'panto', a: 51, b: 47, gap: 20, rim: 4.4, arm: 10.5, bridgeY: .38, bridge: 7, key: true },
    tones: [['Crystal', [3, 5, 2]], ['Black', [2, 5, 3]]], popularity: 6, addedDaysAgo: 65,
  }),
  pair({
    slug: 'honeymoon', name: 'Honeymoon', category: 'sun', audience: 'women', price: 3200, weight: 38, lens: 'fade',
    short: 'Large enough to hide a short night.',
    description: 'Big butterfly lenses in smoke acetate. They cover the eyebrow and most of the cheek, and the arms are wide enough to block light from the side.',
    frame: { shape: 'butterfly', a: 58, b: 52, gap: 16, rim: 4.2, corner: 5.4, lift: 1, end: 7, arm: 14, bridgeY: .30, bridge: 6.4, hingeY: .54, temple: 140 },
    tones: [['Smoke', [3, 5, 1]], ['Black', [2, 4, 1], 'black']], popularity: 7, addedDaysAgo: 112,
  }),
  pair({
    slug: 'lagoon', name: 'Lagoon', category: 'sun', price: 2450, weight: 26, lens: 'green',
    short: 'Shallow water on a clear day.',
    description: 'Mint acetate you can see through, with green lenses. Hold it up to a window before you wear it.',
    frame: { shape: 'oval', a: 51, b: 39, gap: 19, rim: 4.2, arm: 10, bridgeY: .28, bridge: 7, hingeY: .30 },
    tones: [['Mint', [2, 5, 2]], ['Crystal', [1, 3, 2], 'smoke']], featured: true, popularity: 7, addedDaysAgo: 13,
  }),
  pair({
    slug: 'sunroof', name: 'Sunroof', category: 'sun', price: 2900, weight: 28, lens: 'green',
    short: 'Roof, with the blinds down.',
    description: 'The brow frame again, with green lenses and a slightly wider front. Made for driving: the arms are straight and slip under a cap.',
    frame: { shape: 'square', build: 'brow', a: 51, b: 41, gap: 20, rim: 5, corner: 5.6, end: 7.5, bridge: 2, arch: 2.4, bridgeY: .34, cut: .02, hingeY: .56, arm: 12 },
    tones: [['Black', [3, 6, 5]], ['Pine', [1, 3, 2]]], popularity: 6, addedDaysAgo: 150,
  }),
  pair({
    slug: 'harpoon', name: 'Harpoon', category: 'sun', price: 2300, weight: 25, lens: 'smoke',
    short: 'Narrow, fast and slightly rude.',
    description: 'A low nineties shape that sits close to the face. It keeps out less light than the others, and nobody buys it for that.',
    frame: { shape: 'slim', a: 53, b: 28, gap: 18, rim: 4, arm: 13, bridgeY: .22, bridge: 6, hingeY: .30, corner: 4.6 },
    tones: [['Black', [3, 6, 3]], ['Violet', [1, 3, 1], 'violet']], popularity: 6, addedDaysAgo: 28,
  }),
  // ------------------------------------------------------------------ Readers
  pair({
    slug: 'footnote', name: 'Footnote', category: 'readers', price: 950, weight: 19,
    short: 'Low on the nose, so you can look over them at people.',
    description: 'Half-height readers for menus, instructions and the notes at the bottom of the page. They live in a jacket pocket without a case.',
    frame: { shape: 'slim', a: 50, b: 27, gap: 19, rim: 3, thick: 3.6, arm: 7, bridgeY: .20, bridge: 5, hingeY: .30, corner: 3.8, end: 6.5 },
    tones: [['Black', [4, 7, 7, 5, 2]], ['Crystal', [2, 5, 6, 3, 1]]], featured: true, popularity: 8, addedDaysAgo: 200,
  }),
  pair({
    slug: 'book', name: 'Book', category: 'readers', price: 1100, weight: 24,
    short: 'For the chapter you promised yourself.',
    description: 'Round readers with full lenses, for long evenings instead of quick looks. Leave one on the bedside table.',
    frame: { shape: 'panto', a: 46, b: 40, gap: 21, rim: 3.4, thick: 4, arm: 8.5, bridgeY: .38, bridge: 5.8, key: true, end: 6.5 },
    tones: [['Pine', [3, 6, 6, 4, 2]], ['Night tortoise', [2, 5, 5, 4, 1]]], popularity: 7, addedDaysAgo: 84,
  }),
  pair({
    slug: 'zoom', name: 'Zoom', category: 'readers', price: 1050, was: 1250, weight: 23,
    short: 'Squares for screens, small print and splinters.',
    description: 'A wide lens with room to move your eyes from the page to the keyboard. The strength is the same from edge to edge.',
    frame: { shape: 'square', a: 50, b: 36, gap: 19, rim: 3.2, thick: 4, arm: 8.5, bridgeY: .32, bridge: 6, end: 6.5 },
    tones: [['Smoke', [3, 5, 6, 4, 2]], ['Milk', [1, 3, 4, 2, 1]]], popularity: 6, addedDaysAgo: 33,
  }),
  pair({
    slug: 'nook', name: 'Nook', category: 'readers', price: 1200, weight: 12,
    short: 'Twelve grams. Easy to lose, hard to feel.',
    description: 'Tiny steel ovals that fold flat enough for a wallet pocket. The lightest pair we make.',
    frame: { shape: 'oval', build: 'metal', a: 46, b: 30, gap: 21, rim: .95, hingeY: .20, end: 5 },
    tones: [['Silver', [3, 6, 5, 3, 1]], ['Gunmetal', [2, 4, 4, 3, 1]]], popularity: 5, addedDaysAgo: 130,
  }),
];

/** What can go into a pair or in the box with it. One choice from each group. */
export const extras = [
  { slug: 'single', group: 'Lenses', name: 'With your prescription', detail: 'One strength, for far or for near.', price: 950, needs: 'rx', category: 'everyday', sort: 1 },
  { slug: 'varifocal', group: 'Lenses', name: 'Varifocal, with your prescription', detail: 'Street, screen and page in one lens.', price: 2400, needs: 'rx', category: 'everyday', sort: 2 },
  { slug: 'screen', group: 'Lenses', name: 'Screen filter, no strength', detail: 'Makes white screens a little warmer.', price: 350, needs: 'none', category: 'everyday', sort: 3 },
  { slug: 'fades', group: 'Outdoors', name: 'Turns dark in the sun', detail: 'And clear again two minutes after you come in.', price: 800, needs: 'none', category: 'everyday', sort: 4 },
  { slug: 'sun-single', group: 'Lenses', name: 'With your prescription', detail: 'The same tint, ground to your numbers.', price: 1350, needs: 'rx', category: 'sun', sort: 1 },
  { slug: 'polar', group: 'Glare', name: 'Polarised', detail: 'Takes the shine off water and wet roads.', price: 600, needs: 'none', category: 'sun', sort: 4 },
  { slug: 'cord', group: 'Cord', name: 'Black neck cord', detail: 'So they are where you left them.', price: 90, needs: 'none', category: 'readers', sort: 5 },
  { slug: 'name', group: 'Case', name: 'Your name in the case', detail: 'Pressed into the lid, up to 80 letters.', price: 120, needs: 'text', category: null, sort: 6 },
];

export const promos = [
  { code: 'GOODLOOK', kind: 'percent', value: 10, min_subtotal: 0, startsDaysAgo: 80, endsInDays: 70, max_uses: null, once_per_customer: false, note: '10% off everything' },
  { code: 'FIRSTLOOK', kind: 'fixed', value: 200, min_subtotal: 1500, startsDaysAgo: 60, endsInDays: 90, max_uses: 200, once_per_customer: true, note: 'EGP 200 off your first pair' },
  { code: 'ONTHENOSE', kind: 'delivery', value: 0, min_subtotal: 900, startsDaysAgo: 30, endsInDays: 30, max_uses: null, once_per_customer: false, note: 'Free delivery' },
  { code: 'SUNNYSIDE', kind: 'percent', value: 25, min_subtotal: 0, startsDaysAgo: 200, endsInDays: -60, max_uses: null, once_per_customer: false, note: '25% off, summer only' },
  { code: 'NEWEYES', kind: 'percent', value: 15, min_subtotal: 2500, startsDaysAgo: -7, endsInDays: 21, max_uses: 150, once_per_customer: true, note: '15% off for the new year' },
];

// The sample team, for trying the shop. Their passwords are not in the code: see server/lib/logins.js.
export const staff = [
  { first_name: 'Nour', last_name: 'Hamdy', email: 'owner@looksee.test', role: 'owner' },
  { first_name: 'Karim', last_name: 'Adel', email: 'manager@looksee.test', role: 'manager' },
  { first_name: 'Yasmine', last_name: 'Fouad', email: 'staff@looksee.test', role: 'staff' },
];
export const sampleNotes = { name: ['Nadine', 'Kareem', 'M. Saleh', 'Property of Youssef', 'Rana T.', 'Not yours'] };
export const extraShare = .34;                 // how often a made-up order line has an add-on

export const settings = { deliveryFee: 60, freeDeliveryFrom: 2000, announcement: 'Free delivery across Egypt from EGP 2,000' };
