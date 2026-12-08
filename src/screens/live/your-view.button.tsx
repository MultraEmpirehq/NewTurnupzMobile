import TextComponent from "@/shared/components/text/text.component";
import { seatSpot, seatText } from "@/shared/utils/seating";
import React, { memo, useMemo, useState } from "react";
import { Pressable } from "react-native";
import type { TLiveEvent, TLiveUserTicket } from "./live-api";
import Venue3DSheet from "./venue-3d/venue-3d.sheet";
import { ZONE_COLOURS, layoutOf } from "./venue-3d/venue-layouts";

/** Where a ticket puts you: its seat in words and its area, or null. */
export const seatPlaceOf = (ticket: TLiveUserTicket, event?: TLiveEvent) => {
  const area = layoutOf(event?.venueLayout)?.zones.find((zone) => zone.value === ticket.ticket?.zone)?.label ?? null;
  const seat = ticket.seatLabel ?? seatText(ticket.seat);
  return seat || area ? { seat, area } : null;
};

/**
 * "Your view" on a pass: the event's 3D room, standing at your seat (or in
 * your area for a ticket without one), facing the stage.
 */
const YourViewButton = ({ ticket, event }: { ticket: TLiveUserTicket; event: TLiveEvent }) => {
  const [open, setOpen] = useState(false);
  const layout = layoutOf(event.venueLayout);
  const position = layout?.zones.findIndex((zone) => zone.value === ticket.ticket?.zone) ?? -1;
  const area = position >= 0 ? layout!.zones[position] : null;
  const seat = ticket.seatLabel ?? seatText(ticket.seat);

  const zones = useMemo(
    () =>
      area
        ? [
            {
              zone: area.value,
              ticketId: ticket.id,
              title: area.label,
              subtitle: seat ?? ticket.ticket?.name ?? "Your ticket",
              color: ZONE_COLOURS[position % ZONE_COLOURS.length],
              soldOut: false
            }
          ]
        : [],
    [area, position, seat, ticket.id, ticket.ticket?.name]
  );

  if (!layout || !area) return null;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        className="h-11 flex-row items-center justify-center rounded-full bg-white/10 px-6"
      >
        <TextComponent className="font-semibold text-white">Your view</TextComponent>
      </Pressable>
      <Venue3DSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={seat ?? area.label}
        layout={layout.value}
        zones={zones}
        seatView={{ zone: area.value, spot: seatSpot(ticket.seat, ticket.ticket), label: seat ?? area.label }}
      />
    </>
  );
};

export default memo(YourViewButton);
