import React, { memo } from "react";
import Svg, { Path } from "react-native-svg";

/**
 * Plus and minus drawn, not typed: a "+" character sits at a different height
 * on iPhone and Android, so it never quite centres in a round button.
 */
type TProps = { size?: number; color: string; strokeWidth?: number };

export const PlusIcon = memo(
  ({ size = 18, color, strokeWidth = 2.4 }: TProps) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 5v14M5 12h14"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </Svg>
  )
);
PlusIcon.displayName = "PlusIcon";

export const MinusIcon = memo(
  ({ size = 18, color, strokeWidth = 2.4 }: TProps) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M5 12h14"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </Svg>
  )
);
MinusIcon.displayName = "MinusIcon";
