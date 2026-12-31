// Original line engravings for the eight shells, in a 32-unit square.
const icons = [
  '<path d="M9 23 22 10M15 10l8-4 3 3-4 8-7-7Zm-2 4-5 2-3 5 6-1m7-1-2 5-5 3 1-6M8 25l-3 3M8 6v6m-3-3h6M25 21v6m-3-3h6"/>',
  '<path d="M16 2 20 11 30 12 22 19 24 28 16 23 8 28 10 19 2 12 12 11Z M16 2v15L2 12m14 5 14-5M8 28l8-11 8 11"/>',
  Array.from(
    { length: 5 },
    (_, i) =>
      '<ellipse transform="rotate(' +
      i * 72 +
      ' 16 16)" cx="16" cy="9" rx="4.5" ry="7"/>',
  ).join(""),
  '<path d="M4 22V10l2-4h20l2 4v12H4Zm3-11h18v6H7zM16 11v6M8 22v4m16-4v4M12 20h8M2 14v4m28-4v4"/><circle cx="8" cy="20" r="1"/><circle cx="24" cy="20" r="1"/>',
  '<path d="m16 25-5-6C5 17 3 12 2 6l12 6 2 4 2-4 12-6c-1 6-3 11-9 13l-5 6Zm-4 2 4-5 4 5M4 11l6 3m18-3-6 3"/>',
  '<path d="M2 8Q16 20 30 8M4 10l1 10 6-7m1 1 4 10 4-10m1-1 6 7 1-10"/>',
  '<path d="M2 26Q11 21 13 14h6q2 7 11 12ZM16 9V3m-4 7L8 6m12 4 4-4m-13 13 3 1 2-3 3 4 2-2"/>',
  '<path d="m3 9 7 7 6-11 6 11 7-7-4 14H7ZM8 27h16"/>',
];
export const glyph = (i) =>
  '<svg aria-hidden="true" viewBox="0 0 32 32">' + icons[i] + "</svg>";
