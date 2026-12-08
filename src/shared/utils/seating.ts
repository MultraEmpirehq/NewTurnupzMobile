/**
 * Numbered seats, the same rules as the server (common/events/seating.ts):
 * rows lettered from the front (A … Z, AA …), seats numbered from 1, a seat
 * written "C12".
 */
type TSeated = { seatRows?: number | null; seatsPerRow?: number | null };

export const isSeated = (ticket?: TSeated | null) => !!ticket?.seatRows && !!ticket?.seatsPerRow;

/** 0 → "A", 26 → "AA". */
export const rowName = (index: number) =>
  index < 26
    ? String.fromCharCode(65 + index)
    : String.fromCharCode(64 + Math.floor(index / 26)) + String.fromCharCode(65 + (index % 26));

const SEAT = /^([A-Z]{1,2})(\d{1,3})$/;

export const parseSeat = (seat?: string | null) => {
  const match = seat ? SEAT.exec(seat) : null;
  if (!match) return null;
  const [, letters, digits] = match;
  const row =
    letters.length === 1 ? letters.charCodeAt(0) - 65 : (letters.charCodeAt(0) - 64) * 26 + letters.charCodeAt(1) - 65;
  return { row, number: Number(digits), letters };
};

/** "Row C · Seat 12". */
export const seatText = (seat?: string | null) => {
  const parsed = parseSeat(seat);
  return parsed ? `Row ${parsed.letters} · Seat ${parsed.number}` : null;
};

/** Where a seat sits in its block, 0–1 front to back and left to right, for the 3D view. */
export const seatSpot = (seat: string | null | undefined, ticket?: TSeated | null) => {
  const parsed = parseSeat(seat);
  if (!parsed || !isSeated(ticket)) return null;
  const rows = ticket!.seatRows!;
  const perRow = ticket!.seatsPerRow!;
  return {
    row: rows > 1 ? parsed.row / (rows - 1) : 0.5,
    seat: perRow > 1 ? (parsed.number - 1) / (perRow - 1) : 0.5
  };
};
