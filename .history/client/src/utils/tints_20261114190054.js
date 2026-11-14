// Placeholder backgrounds, in the same order as your design
export const tints = ["bg-blush-soft", "bg-cream", "bg-lavender", "bg-sage"];

// Same id always gets the same color
export function tintFor(id) {
  return tints[id % tints.length];
}
