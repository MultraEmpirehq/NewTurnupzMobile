import { atCurrentPrice, earlyBirdNote } from "./early-bird";

const regular = { amount: 20000, formatted: { withCurrency: "₦20,000.00" } };
const early = { amount: 10000, formatted: { withCurrency: "₦10,000.00" } };

describe("early bird", () => {
  it("prices a ticket at what it costs now, keeping its usual price", () => {
    const ticket = atCurrentPrice({ price: regular, currentPrice: early });
    expect(ticket.price).toBe(early);
    expect(ticket.regularPrice).toBe(regular);
    expect(atCurrentPrice({ price: regular }).price).toBe(regular);
  });

  it("says how many are left, until when, and the price after", () => {
    expect(
      earlyBirdNote(
        {
          earlyBird: {
            price: early,
            endsAt: "2026-12-01T09:00:00.000Z",
            left: 12
          },
          regularPrice: regular
        },
        "Africa/Lagos"
      )
    ).toBe("Early bird: 12 left, until Tue, 1 Dec. Then ₦20,000.00.");
    expect(
      earlyBirdNote({
        earlyBird: { price: early, endsAt: null, left: 3 },
        regularPrice: regular
      })
    ).toBe("Early bird: 3 left. Then ₦20,000.00.");
  });

  it("says nothing when there's no early bird on", () => {
    expect(
      earlyBirdNote({ earlyBird: null, regularPrice: regular })
    ).toBeNull();
  });
});
