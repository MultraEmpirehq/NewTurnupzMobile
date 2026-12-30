import { forwardRef } from "react";
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  TextInput as RNTextInput,
  TextInputProps,
  View
} from "react-native";

import TextComponent from "@/shared/components/text/text.component";
import { BRAND } from "@/shared/utils/brand-colors";
import { MAX_FONT_SCALE } from "@/shared/utils/fonts";

/**
 * On iPhone a one-line box with a line height (text-base and the like carry
 * one) draws its text low, near the bottom edge, more so as text gets bigger.
 * One line needs no line height, so it's dropped there.
 */
const ONE_LINE_IOS = { lineHeight: undefined };

/** iPhone number pads have no key to close them; these get the Done bar. */
const NUMBER_PADS = new Set([
  "phone-pad",
  "number-pad",
  "decimal-pad",
  "numeric"
]);
const DONE_BAR = "turnupz-done-bar";

/**
 * React Native's TextInput, capped like the app's text: it follows the phone's
 * text size up to MAX_FONT_SCALE, so typing boxes never outgrow their layouts.
 */
export const TextInput = forwardRef<RNTextInput, TextInputProps>(
  ({ style, ...props }, ref) => {
    const ios = Platform.OS === "ios";
    const numberPad = ios && NUMBER_PADS.has(props.keyboardType ?? "");
    return (
      <RNTextInput
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        inputAccessoryViewID={numberPad ? DONE_BAR : undefined}
        {...props}
        style={[style, ios && !props.multiline ? ONE_LINE_IOS : undefined]}
        ref={ref}
      />
    );
  }
);
TextInput.displayName = "TextInput";

/** The instance type, so `useRef<TextInput>` keeps working. */
export type TextInput = RNTextInput;

/**
 * The Done bar above iPhone number pads. Rendered once, at the app's root;
 * every number box above links to it.
 */
export const KeyboardDoneBar = () =>
  Platform.OS === "ios" ? (
    <InputAccessoryView nativeID={DONE_BAR}>
      <View
        className="flex-row justify-end border-t px-4 py-2"
        style={{ backgroundColor: "#F7F8FB", borderColor: "#E3E7ED" }}
      >
        <Pressable
          onPress={Keyboard.dismiss}
          accessibilityRole="button"
          hitSlop={10}
          className="px-2 py-1"
        >
          <TextComponent
            className="text-base font-bold"
            style={{ color: BRAND.link }}
          >
            Done
          </TextComponent>
        </Pressable>
      </View>
    </InputAccessoryView>
  ) : null;
