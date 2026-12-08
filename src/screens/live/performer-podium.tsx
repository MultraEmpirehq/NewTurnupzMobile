import React, { memo } from "react";
import { Pressable, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import VerifiedName from "@/shared/components/verified-name/verified-name.component";
import TextComponent from "@/shared/components/text/text.component";
import { BRAND } from "@/shared/utils/brand-colors";
import { PERFORMER_TYPE_LABELS, TLivePerformerSummary } from "./live-api";
import { PerformerAvatar } from "./performer-avatar";

const INK = "#0b1d2a";
const BLUE = "#00b2ff";

const PodiumSpot = ({
  performer,
  place,
  onPress
}: {
  performer: TLivePerformerSummary;
  place: 1 | 2 | 3;
  onPress: () => void;
}) => {
  const size = place === 1 ? 96 : 76;
  const height = place === 1 ? 70 : place === 2 ? 52 : 40;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Number ${place}, ${performer.name}`}
      className="flex-1 items-center"
    >
      <View>
        <View
          className="rounded-full p-1"
          // The podium ring: brand blue for first, greys for second and third.
          style={{ backgroundColor: place === 1 ? BRAND.blue : place === 2 ? "#a1a1aa" : "#d4d4d8" }}
        >
          <PerformerAvatar performer={performer} size={size} />
        </View>
        <View className="absolute -bottom-2 self-center rounded-full px-2.5 py-0.5" style={{ backgroundColor: INK }}>
          <TextComponent className="text-xs font-bold text-white">{place}</TextComponent>
        </View>
      </View>
      <View className="mt-4 px-1">
        <VerifiedName name={performer.name} verified={performer.isVerified} centered className="text-sm font-bold text-zinc-950" />
      </View>
      <TextComponent numberOfLines={1} className="text-[11px] text-zinc-500">
        {PERFORMER_TYPE_LABELS[performer.type]}
      </TextComponent>
      <LinearGradient
        colors={place === 1 ? [BLUE, BRAND.blueDeep] : ["#e9eef6", "#dfe6f0"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ height, alignSelf: "stretch", marginTop: 10, marginHorizontal: 6, borderTopLeftRadius: 14, borderTopRightRadius: 14 }}
      />
    </Pressable>
  );
};

/** A chart's top three on a podium (second, first, third), as on the web. */
const PerformerPodium = ({
  performers,
  onOpen
}: {
  performers: TLivePerformerSummary[];
  onOpen: (id: string) => void;
}) => {
  const [first, second, third] = performers;
  if (!first) return null;
  return (
    <View className="mx-4 flex-row items-end rounded-3xl bg-white px-2 pt-5">
      {second && <PodiumSpot performer={second} place={2} onPress={() => onOpen(second.id)} />}
      <PodiumSpot performer={first} place={1} onPress={() => onOpen(first.id)} />
      {third && <PodiumSpot performer={third} place={3} onPress={() => onOpen(third.id)} />}
    </View>
  );
};

export default memo(PerformerPodium);
