const PALETTE = [
  "#2563EB",
  "#16A34A",
  "#EA580C",
  "#9333EA",
  "#DB2777",
  "#0891B2",
  "#CA8A04",
  "#DC2626",
];

// Couleur stable pour un libellé (ex : une matière garde toujours la même couleur)
export const colorFor = (key: string | undefined | null) => {
  const str = key ?? "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
};
