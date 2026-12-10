// Free vs Premium. Change the numbers here to tweak the limits.

import { freshen, type Game } from "./game";

export type Plan = "free" | "premium";

export const FREE_LIMITS = {
  questionsPerDay: 50, // Practice questions answered per day
  examsPerWeek: 1, // Exam Mode sessions started per week
  uploadsPerMonth: 3, // Notes/PDF uploads for AI question generation per month
};

export const PRICES = { monthly: "A$4.99", yearly: "A$29.99" };

export function usage(g0: Game) {
  const g = freshen(g0);
  return {
    questionsLeft: Math.max(0, FREE_LIMITS.questionsPerDay - g.dayAnswered),
    examsLeft: Math.max(0, FREE_LIMITS.examsPerWeek - g.weekExams),
    uploadsLeft: Math.max(0, FREE_LIMITS.uploadsPerMonth - g.monthUploads),
  };
}
