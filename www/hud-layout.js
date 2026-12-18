'use strict';

// Use the same edge insets for both teams, even if only one edge has a notch.
// Some landscape WebViews return zero for the inset until rotation settles.
function hudLayout(width, height, safe, count, tutorial, touch) {
  const gutter = touch && width > height ? Math.min(56, width * .058) : 6;
  const inset = Math.max(gutter, safe.l, safe.r) + 9;
  const left = inset, right = width - inset - (tutorial ? 58 : 0);
  const top = safe.t + 10, gap = 9;
  if (tutorial) {
    const w = Math.min(150, (right - left) * .18);
    return {left, right, top, w, h: Math.min(47, height * .105, w * .43)};
  }
  const half = width / 2 - 35 - inset; // 50px pause control plus clearance for shake
  const team = Math.ceil(count / 2);
  const columns = Math.max(1, Math.min(team, Math.floor((half + gap) / (62 + gap))));
  const slot = (half - gap * (columns - 1)) / columns;
  const h = Math.min(48, Math.max(36, height * .1), slot / 2.18);
  const w = Math.min(3.55 * h, slot);
  // A second line must also leave room for the weapon and its timer.
  const stride = h + Math.ceil(h * .45) + 20;
  const bottom = top + (Math.ceil(team / columns) - 1) * stride + Math.max(h, 50);
  return {left, right, top, gap, team, columns, w, h, stride, bottom};
}
if (typeof module !== 'undefined') module.exports = hudLayout;
