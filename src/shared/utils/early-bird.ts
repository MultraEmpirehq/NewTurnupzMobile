import { formatEventDay } from "@/shared/utils/event-time";

type TPriced = { amount: number; formatted?: { withCurrency?: string } };

/** A ticket's early bird while it's on, as the api sends it. */
export type TEarlyBird = {
  price: TPriced;
  endsAt: string | null;
  /** Places left at the early bird price; null when there's no limit. */
  left: number | null;
};

/**
 * A ticket at the price a buyer pays now (the early bird while it's on), its
 * usual price kept as regularPrice.
 */
export const atCurrentPrice = <
  T extends { price: TPriced; currentPrice?: TPriced }
>(
  ticket: T
) => ({
  ...ticket,
  regularPrice: ticket.price,
  price: ticket.currentPrice ?? ticket.price
});

/**
 * "Early bird: 12 left, until Mon, 1 Dec. Then ₦20,000." or null when there's
 * no early bird on. Same wording as the website.
 */
export const earlyBirdNote = (
  ticket: { earlyBird?: TEarlyBird | null; regularPrice?: TPriced },
  timezone?: string | null
) => {
  const early = ticket.earlyBird;
  if (!early) return null;
  const until = early.endsAt
    ? `until ${formatEventDay(early.endsAt, timezone, { withYear: false })}`
    : null;
  const left = early.left != null ? `${early.left} left` : null;
  const regular = ticket.regularPrice?.formatted?.withCurrency;
  const then = regular ? ` Then ${regular}.` : "";
  return `Early bird: ${[left, until].filter(Boolean).join(", ")}.${then}`;
};
