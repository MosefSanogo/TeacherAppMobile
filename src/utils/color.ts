// Couleurs des matières et des initiales (pas de bleu)
const PALETTE = [
  "#047857", // émeraude
  "#C2410C", // orange
  "#7C3AED", // violet
  "#BE185D", // framboise
  "#A16207", // ocre
  "#0F766E", // sarcelle
  "#B91C1C", // rouge
  "#4D7C0F", // olive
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
