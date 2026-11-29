// Dates venant de MySQL : "2026-11-27T08:30:00.000Z" ou "2026-11-27 08:30:00"
export const parseDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const d = new Date(value.includes("T") ? value : value.replace(" ", "T"));
  return isNaN(d.getTime()) ? null : d;
};

// "À l'instant", "Il y a 5 min", "Il y a 3 h", "Hier", "Lundi", "12 nov."
export const formatRelative = (value?: string | null): string => {
  const d = parseDate(value);
  if (!d) return "";

  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return "À l'instant";
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  if (diffMin < 60 * 6) return `Il y a ${Math.floor(diffMin / 60)} h`;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(d);
  day.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86400000);

  if (diffDays === 0) {
    return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) {
    const name = d.toLocaleDateString("fr-FR", { weekday: "long" });
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}),
  });
};

// "jeudi 27 novembre 2026 à 08:30"
export const formatLong = (value?: string | null): string => {
  const d = parseDate(value);
  if (!d) return "";
  const date = d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${date} à ${time}`;
};

// "Bonjour" / "Bonsoir" selon l'heure
export const greeting = () => (new Date().getHours() < 18 ? "Bonjour" : "Bonsoir");

// Dates "jour" saisies par l'école dans différents formats :
// "2026-11-20", "20/11/2026", "20-11-2026" -> "20 nov. 2026"
export const formatJour = (value?: string | null): string => {
  if (!value) return "";
  const v = String(value).trim();
  let d: Date | null = null;

  const fr = v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (fr) {
    d = new Date(Number(fr[3]), Number(fr[2]) - 1, Number(fr[1]));
  } else {
    const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
    d = iso ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])) : parseDate(v);
  }

  if (!d || isNaN(d.getTime())) return v;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
};

// Montant en FCFA : 15000 -> "15 000 FCFA"
export const formatMontant = (montant: number) =>
  `${new Intl.NumberFormat("fr-FR").format(Number(montant) || 0)} FCFA`;
