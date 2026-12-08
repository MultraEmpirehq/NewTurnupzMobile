import React, { memo, useState } from "react";
import { createMMKV } from "react-native-mmkv";
import { Pressable, View } from "react-native";
import { Path, Svg } from "react-native-svg";
import TextComponent from "@/shared/components/text/text.component";
import { onError, onSuccess } from "@/shared/components/status/toast";
import { constructErrorMessage } from "@/api/functions";
import { TRatingTarget, useMyRatings, useRate } from "./live-api";

/** "Not now" on an event's card, remembered on this phone. */
const dismissals = createMMKV({ id: "turnup-rating-dismissed" });

const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";
const FILL = "#0577FA";
const EMPTY = "#cde4fe";

/** Five stars for one thing, with the one you gave filled in. */
const StarRow = ({ label, given, busy, onRate }: { label: string; given: number; busy: boolean; onRate: (stars: number) => void }) => (
  <View className="flex-row items-center justify-between gap-2">
    <TextComponent numberOfLines={1} className="flex-1 text-sm font-semibold text-zinc-950">{label}</TextComponent>
    <View className="flex-row" accessibilityRole="radiogroup" accessibilityLabel={`Rate ${label}`}>
      {[1, 2, 3, 4, 5].map((stars) => (
        <Pressable
          key={stars}
          onPress={() => onRate(stars)}
          disabled={busy}
          accessibilityRole="radio"
          accessibilityState={{ checked: given === stars }}
          accessibilityLabel={`${stars} ${stars === 1 ? "star" : "stars"}`}
          className="size-10 items-center justify-center"
        >
          <Svg width={26} height={26} viewBox="0 0 24 24">
            <Path d={STAR} fill={stars <= given ? FILL : EMPTY} />
          </Svg>
        </Pressable>
      ))}
    </View>
  </View>
);

/**
 * After an event, someone who was there (scanned in) rates it and its venue: five stars
 * each, changeable, and optional: the X puts it away for this event. The web
 * shows the same card.
 */
const RateEvent = ({ eventId, signedIn }: { eventId: string; signedIn: boolean }) => {
  const { data } = useMyRatings(eventId, signedIn);
  const rate = useRate(eventId);
  const [dismissed, setDismissed] = useState(() => dismissals.getBoolean(eventId) ?? false);
  if (!data?.canRate || dismissed) return null;

  const give = (target: TRatingTarget, stars: number) =>
    rate.mutate(
      { target, stars },
      {
        onSuccess: () => onSuccess("Thanks for rating it."),
        onError: (error) => onError(constructErrorMessage(error as TApiErrorResponseType, "Couldn't save that. Try again."))
      }
    );

  return (
    <View className="mt-4 gap-3 rounded-3xl border border-black/5 bg-white p-4">
      <Pressable
        onPress={() => {
          dismissals.set(eventId, true);
          setDismissed(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Not now"
        hitSlop={10}
        className="absolute right-2 top-2 z-10 size-9 items-center justify-center"
      >
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Path d="M6 6l12 12M18 6L6 18" stroke="#A1A1AA" strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      </Pressable>
      <View className="gap-0.5 pr-8">
        <TextComponent className="text-base font-semibold text-zinc-950">How was it?</TextComponent>
        <TextComponent className="text-sm text-zinc-500">Your stars help others pick what to go to. Optional.</TextComponent>
      </View>
      <StarRow label="The event" given={data.event.stars ?? 0} busy={rate.isPending} onRate={(stars) => give("event", stars)} />
      {!!data.venue && (
        <StarRow label={data.venue.name} given={data.venue.stars ?? 0} busy={rate.isPending} onRate={(stars) => give("venue", stars)} />
      )}
    </View>
  );
};

export default memo(RateEvent);
