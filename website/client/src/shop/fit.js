// Three widths of the same pair. Six millimetres apart: two for each lens and two for the bridge.
import { SHAPES } from './fx/outline.js';

const STEP = { Narrow: -6, Medium: 0, Wide: 6 };
export const isStrength = size => /^\+/.test(size || '');
/** The numbers of a pair in one of its widths, in millimetres. Pairs without a drawing have none. */
export function measures(model, size) {
  if (!model?.wide) return null; const s = STEP[size] ?? 0, whole = !!SHAPES[model.shape]?.whole;
  return { wide: model.wide + s, lens: whole ? null : model.a + s / 3, gap: whole ? null : (model.gap ?? 21) + s / 3, high: model.b, temple: 145 + s / 6 * 5, scale: (model.wide + s) / model.wide };
}
