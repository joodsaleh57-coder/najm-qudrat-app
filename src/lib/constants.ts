/**
 * Application-wide constants.
 * Centralized here to avoid magic strings/numbers scattered in the codebase.
 */

export const APP_NAME = "نجم" as const; // "Najm" = Star in Arabic
export const APP_NAME_EN = "Najm" as const;
export const APP_TAGLINE = "طريقك نحو التفوق في اختبار القدرات" as const; // Your path to Qudrat excellence
export const APP_TAGLINE_EN = "Your path to Qudrat excellence" as const;

export const QUDRAT_SECTIONS = {
  VERBAL: "verbal",
  QUANTITATIVE: "quantitative",
} as const;

export const DIFFICULTY_LEVELS = {
  EASY: 1,
  MEDIUM: 2,
  HARD: 3,
  EXPERT: 4,
} as const;

export const NAV_ITEMS = [
  { label: "الرئيسية", labelEn: "Home", href: "/" },
  { label: "التدريب", labelEn: "Practice", href: "/practice" },
  { label: "الاختبارات", labelEn: "Tests", href: "/tests" },
  { label: "التقدم", labelEn: "Progress", href: "/progress" },
] as const;
