const LOCALE = "pt-BR";

const averageFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const countFormat = new Intl.NumberFormat(LOCALE);
const relativeFormat = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
const fullDateFormat = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "long",
  timeStyle: "short",
});

// Word shown next to the stars while choosing a score.
export const SCORE_LABELS: Record<number, string> = {
  1: "Péssimo",
  2: "Ruim",
  3: "Regular",
  4: "Bom",
  5: "Ótimo",
};

export function formatAverage(value: number): string {
  return averageFormat.format(value);
}

export function formatFeedbackCount(count: number): string {
  return `${countFormat.format(count)} ${count === 1 ? "avaliação" : "avaliações"}`;
}

export function formatStars(score: number): string {
  return score === 1 ? "1 estrela" : `${score} estrelas`;
}

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 60 * 60 * 24 * 365],
  ["month", 60 * 60 * 24 * 30],
  ["week", 60 * 60 * 24 * 7],
  ["day", 60 * 60 * 24],
  ["hour", 60 * 60],
  ["minute", 60],
];

// "agora mesmo", "há 5 minutos", "ontem", "há 3 semanas"…
export function formatRelativeTime(iso: string, now: number): string {
  // A clock slightly ahead on the server must not produce "em 1 minuto".
  const seconds = Math.min(0, Math.round((Date.parse(iso) - now) / 1000));
  const elapsed = Math.abs(seconds);
  if (Number.isNaN(elapsed) || elapsed < 45) {
    return "agora mesmo";
  }
  for (const [unit, size] of UNITS) {
    if (elapsed >= size) {
      return relativeFormat.format(Math.round(seconds / size), unit);
    }
  }
  return relativeFormat.format(-1, "minute");
}

export function formatFullDate(iso: string): string {
  return fullDateFormat.format(new Date(iso));
}
