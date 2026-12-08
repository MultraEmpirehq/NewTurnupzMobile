import TextComponent from "@/shared/components/text/text.component";
import { BRAND } from "@/shared/utils/brand-colors";
import { rowName, seatText } from "@/shared/utils/seating";
import React, { memo, useEffect, useMemo } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useTicketSeats } from "./live-api";

const ACCENT = "#00B2FF";
const SEAT = 26;

/**
 * Pick numbered seats for one ticket type: the stage at the top, row A
 * nearest it. Tapping a free seat adds it; once you have one per ticket, the
 * oldest pick moves to the new one.
 */
const SeatChart = ({
  eventId,
  ticketId,
  ticketName,
  count,
  picked,
  onChange,
  onView
}: {
  eventId: string;
  ticketId: string;
  ticketName: string;
  count: number;
  picked: string[];
  onChange: (seats: string[]) => void;
  /** "View" for a picked seat, when the event has a 3D view. */
  onView?: (seat: string) => void;
}) => {
  const { data, isLoading, isError } = useTicketSeats(eventId, ticketId);
  const taken = useMemo(() => new Set(data?.taken ?? []), [data]);

  // A seat someone else just took drops out of your picks.
  useEffect(() => {
    if (picked.some((seat) => taken.has(seat))) onChange(picked.filter((seat) => !taken.has(seat)));
  }, [taken, picked, onChange]);

  const toggle = (seat: string) =>
    onChange(picked.includes(seat) ? picked.filter((item) => item !== seat) : [...picked, seat].slice(-count));

  const left = count - picked.length;
  const aisle = data && data.perRow >= 12 ? Math.ceil(data.perRow / 2) : 0;

  return (
    <View className="mt-3 gap-3 rounded-2xl border border-zinc-200 p-4">
      <View className="flex-row items-baseline justify-between gap-2">
        <TextComponent className="flex-1 font-bold text-zinc-950" numberOfLines={1}>
          Your seats · {ticketName}
        </TextComponent>
        <TextComponent className="text-sm font-semibold" style={{ color: left > 0 ? BRAND.blueDeep : "#71717a" }}>
          {left > 0 ? `Pick ${left} more` : "All picked"}
        </TextComponent>
      </View>

      {isLoading && <ActivityIndicator color={ACCENT} />}
      {isError && <TextComponent className="text-sm text-zinc-500">Seats couldn&apos;t load. Pull to refresh.</TextComponent>}

      {data && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="gap-1.5 px-1">
            <View className="mb-1 h-2 self-center rounded-full" style={{ width: "70%", backgroundColor: ACCENT }} />
            <TextComponent className="mb-1 text-center text-[10px] font-bold tracking-widest text-zinc-400">
              STAGE
            </TextComponent>
            {Array.from({ length: data.rows }, (_, row) => {
              const letters = rowName(row);
              return (
                <View key={letters} className="flex-row items-center gap-1">
                  <TextComponent className="w-6 text-right text-[11px] font-semibold text-zinc-400">{letters}</TextComponent>
                  {Array.from({ length: data.perRow }, (_, index) => {
                    const seat = `${letters}${index + 1}`;
                    const gone = taken.has(seat);
                    const mine = picked.includes(seat);
                    return (
                      <Pressable
                        key={seat}
                        disabled={gone}
                        onPress={() => toggle(seat)}
                        accessibilityRole="button"
                        accessibilityLabel={`Row ${letters} seat ${index + 1}${gone ? ", taken" : ""}`}
                        accessibilityState={{ selected: mine, disabled: gone }}
                        hitSlop={2}
                        className="items-center justify-center rounded-t-md rounded-b-sm border"
                        style={{
                          width: SEAT,
                          height: SEAT,
                          marginLeft: aisle && index === aisle ? 10 : 0,
                          backgroundColor: mine ? ACCENT : gone ? "#d4d4d8" : "#ffffff",
                          borderColor: mine ? "#0577FA" : gone ? "#d4d4d8" : "#d4d4d8"
                        }}
                      >
                        {mine && <TextComponent className="text-[9px] font-bold text-white">{index + 1}</TextComponent>}
                      </Pressable>
                    );
                  })}
                  <TextComponent className="w-6 text-[11px] font-semibold text-zinc-400">{letters}</TextComponent>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      <View className="flex-row flex-wrap gap-4">
        {[
          ["Free", "#ffffff"],
          ["Yours", ACCENT],
          ["Taken", "#d4d4d8"]
        ].map(([label, colour]) => (
          <View key={label} className="flex-row items-center gap-1.5">
            <View className="size-3 rounded-sm border border-zinc-300" style={{ backgroundColor: colour }} />
            <TextComponent className="text-xs text-zinc-500">{label}</TextComponent>
          </View>
        ))}
      </View>

      {picked.length > 0 && (
        <View className="flex-row flex-wrap gap-2">
          {picked.map((seat) => (
            <View key={seat} className="flex-row items-center gap-2 rounded-full py-1.5 pl-3 pr-1.5" style={{ backgroundColor: "#E5F7FF" }}>
              <TextComponent className="text-sm font-bold" style={{ color: BRAND.blueDeep }}>
                {seatText(seat)}
              </TextComponent>
              {onView && (
                <Pressable onPress={() => onView(seat)} hitSlop={6} className="rounded-full bg-white px-2.5 py-1">
                  <TextComponent className="text-xs font-bold" style={{ color: BRAND.blueDeep }}>
                    View
                  </TextComponent>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

export default memo(SeatChart);
