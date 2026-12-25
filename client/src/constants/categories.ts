export const CATEGORIES = [
  "Technology",
  "Art",
  "Community",
  "Health",
  "Education",
  "Environment",
] as const;

export type Category = (typeof CATEGORIES)[number];
