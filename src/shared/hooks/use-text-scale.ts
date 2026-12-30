import { useWindowDimensions } from "react-native";

import { useAccessibilityStore } from "@/shared/stores/accessibility.store";
import { MAX_FONT_SCALE } from "@/shared/utils/fonts";

/**
 * How much bigger than its design size the app draws text: the phone's text
 * size (up to MAX_FONT_SCALE), with the app's own Larger text on top. For the
 * few layouts with fixed heights that text has to fit in. Never below 1, so
 * those layouts don't shrink under small text.
 */
export const useTextScale = () => {
  const { fontScale } = useWindowDimensions();
  const largerText = useAccessibilityStore((state) => state.largerText);
  return (
    Math.max(1, Math.min(fontScale, MAX_FONT_SCALE)) * (largerText ? 1.15 : 1)
  );
};
