import React, { memo } from "react";
import { Pressable, View } from "react-native";
import VerifiedName from "@/shared/components/verified-name/verified-name.component";
import CustomImage from "@/shared/components/images/custom-image/custom-image.component";
import TextComponent from "@/shared/components/text/text.component";
import FollowButton from "@/screens/profile/follow-button";
import { PerformerAvatar } from "./performer-avatar";
import { PERFORMER_TYPE_LABELS, TLivePerformer, TLivePerformerSummary, TLiveVenue } from "./live-api";

/**
 * The one card for a performer, a venue and a planner, the same everywhere and
 * matching the web's. Give `width` in a side-scrolling rail; without it a card
 * fills its column or the list.
 */

const INK = "#010c19";
const BLUE_TEXT = "#045fc8";
const CARD = "overflow-hidden rounded-3xl border border-black/5 bg-white";

const RankBadge = ({ rank }: { rank: number }) => (
  <View className="absolute left-3 top-3 z-10 rounded-full px-2 py-0.5" style={{ backgroundColor: INK }}>
    <TextComponent className="text-xs font-extrabold text-white">#{rank}</TextComponent>
  </View>
);

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export const PerformerCard = memo(
  ({
    performer,
    rank: chartRank,
    headliner,
    width,
    onPress
  }: {
    performer: TLivePerformerSummary & Partial<Pick<TLivePerformer, "upcomingEventsCount">>;
    rank?: number;
    /** Top of the bill (shown when an event has several performers). */
    headliner?: boolean;
    width?: number;
    onPress?: () => void;
  }) => {
    // Their world chart place, unless another (a region's) is given.
    const rank = chartRank ?? performer.rank;
    return (
    <Pressable
      onPress={onPress}
      // Performers not verified yet have no page to open.
      disabled={!onPress || performer.isVerified === false}
      accessibilityRole="button"
      accessibilityLabel={`${rank ? `Number ${rank}, ` : ""}${performer.name}${headliner ? ", headliner" : ""}`}
      className={`${CARD} items-center gap-2 px-3 pb-4 pt-5`}
      style={width ? { width } : { flex: 1 }}
    >
      {!!rank && <RankBadge rank={rank} />}
      {headliner && (
        <View className="absolute right-3 top-3 z-10 rounded-full bg-[#00b2ff] px-2 py-0.5">
          <TextComponent className="text-[10px] font-bold tracking-wider text-white">HEADLINER</TextComponent>
        </View>
      )}
      <PerformerAvatar performer={performer} size={88} />
      <VerifiedName name={performer.name} verified={performer.isVerified} className="text-base font-bold text-zinc-950" />
      <TextComponent numberOfLines={1} className="text-xs text-zinc-500">
        {PERFORMER_TYPE_LABELS[performer.type] ?? "Performer"}
      </TextComponent>
      {!!performer.upcomingEventsCount && (
        <View className="rounded-full bg-[#e6f1fe] px-2.5 py-1">
          <TextComponent className="text-[11px] font-bold" style={{ color: BLUE_TEXT }}>
            {plural(performer.upcomingEventsCount, "event")} coming up
          </TextComponent>
        </View>
      )}
    </Pressable>
    );
  }
);
PerformerCard.displayName = "PerformerCard";

export const VenueCard = memo(
  ({ venue, width, onPress }: { venue: TLiveVenue; width?: number; onPress: () => void }) => {
    const place = [venue.city, venue.country].filter(Boolean).join(", ");
    const details = [place, venue.totalAvailableSeat ? `Up to ${venue.totalAvailableSeat.toLocaleString()} people` : ""]
      .filter(Boolean)
      .join(" · ");
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`See events at ${venue.name}`}
        className={`${CARD} ${width ? "" : "mx-4 mb-5"}`}
        style={width ? { width } : undefined}
      >
        <View className="aspect-[4/3] w-full bg-[#eef6ff]">
          {!!venue.images?.[0] && (
            <CustomImage className="size-full" imageClassName="size-full" source={{ uri: venue.images[0] }} contentFit="cover" />
          )}
        </View>
        <View className="gap-1 px-4 py-3.5">
          <View className="flex-row items-center justify-between gap-2">
            <TextComponent numberOfLines={1} className="flex-1 text-base font-semibold text-zinc-950">
              {venue.name}
            </TextComponent>
            {venue.rating != null && (
              <TextComponent className="text-sm font-semibold text-zinc-950">★ {venue.rating.toFixed(1)}</TextComponent>
            )}
          </View>
          {!!details && (
            <TextComponent numberOfLines={1} className="text-sm text-zinc-500">
              {details}
            </TextComponent>
          )}
          {!!venue.upcomingEvents && (
            <TextComponent className="mt-0.5 text-xs font-bold" style={{ color: BLUE_TEXT }}>
              {plural(venue.upcomingEvents, "event")} coming up
            </TextComponent>
          )}
        </View>
      </Pressable>
    );
  }
);
VenueCard.displayName = "VenueCard";

export const PlannerCard = memo(
  ({
    planner,
    width,
    onPress
  }: {
    planner: { id?: string; name: string; image?: string | null; upcomingEvents: number };
    width?: number;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`See events by ${planner.name}`}
      className={`${CARD} flex-row items-center gap-3 p-3 ${width ? "" : "mx-4 mb-3"}`}
      style={width ? { width } : undefined}
    >
      <PerformerAvatar performer={{ name: planner.name, image: planner.image ?? undefined }} size={52} />
      <View className="flex-1">
        <TextComponent numberOfLines={1} className="text-base font-bold text-zinc-950">
          {planner.name}
        </TextComponent>
        <TextComponent className="text-xs text-zinc-500">{plural(planner.upcomingEvents, "event")} coming up</TextComponent>
      </View>
      {!!planner.id && <FollowButton type="PLANNER" id={planner.id} name={planner.name} size="sm" />}
    </Pressable>
  )
);
PlannerCard.displayName = "PlannerCard";
