import React from "react";
import { LinearGradient } from "expo-linear-gradient";
import CustomImage from "@/shared/components/images/custom-image/custom-image.component";
import TextComponent from "@/shared/components/text/text.component";
import { BRAND } from "@/shared/utils/brand-colors";
import { TLivePerformerSummary } from "./live-api";

const BLUE = "#00b2ff";
const ACCENT = BRAND.blueDeep;

const initialsOf = (name: string) =>
  name
    .replace(/["“”]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

/** A performer's photo, or their initials on the brand gradient. */
export const PerformerAvatar = ({
  performer,
  size
}: {
  performer: Pick<TLivePerformerSummary, "name" | "image">;
  size: number;
}) =>
  performer.image ? (
    <CustomImage
      className="overflow-hidden"
      imageClassName="size-full"
      style={{ width: size, height: size, borderRadius: size / 2 }}
      source={{ uri: performer.image }}
      contentFit="cover"
    />
  ) : (
    <LinearGradient
      colors={[BLUE, ACCENT]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center"
      }}
    >
      <TextComponent allowFontScaling={false} className="font-bold text-white" style={{ fontSize: size * 0.34, lineHeight: size * 0.44 }}>
        {initialsOf(performer.name)}
      </TextComponent>
    </LinearGradient>
  );
