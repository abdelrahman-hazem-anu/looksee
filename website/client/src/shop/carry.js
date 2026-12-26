// The picture you press flies to its place on the next page. Only one picture may carry the name at a time.
export const carried = { slug: '' };
export function carry(slug, el) {
  carried.slug = slug;
  document.querySelectorAll('[data-carries]').forEach(x => { x.style.viewTransitionName = 'none'; });
  if (el) { el.dataset.carries = ''; el.style.viewTransitionName = 'pair'; }
}
