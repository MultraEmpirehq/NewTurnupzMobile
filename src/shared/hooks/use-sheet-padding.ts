import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Bottom padding for a bottom sheet's panel: clear of the iPhone's home bar
 * and Android's navigation buttons, so a sheet's last buttons are never hidden
 * under them.
 */
export const useSheetPadding = (extra = 16) => ({
  paddingBottom: useSafeAreaInsets().bottom + extra
});
