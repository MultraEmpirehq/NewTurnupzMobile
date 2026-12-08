/**
 * Boosted events first (paid to be seen on Explore), the rest in the order
 * given. Every card is the same size; a boosted one also says Sponsored.
 * The web and the app share this rule.
 */
export const boostedFirst = <T extends { boosted?: boolean }>(events: T[]): T[] => [
  ...events.filter((event) => event.boosted),
  ...events.filter((event) => !event.boosted),
];
