import { LinearGradient } from "expo-linear-gradient";
import { Image as ExpoImage } from "expo-image";
import { cssInterop } from "nativewind";
import { FlashList } from "@shopify/flash-list";
import {
  KeyboardAvoidingView,
  KeyboardAwareScrollView
} from "react-native-keyboard-controller";

cssInterop(ExpoImage, {
  className: {
    target: "style"
  }
});

cssInterop(LinearGradient, {
  className: {
    target: "style"
  }
});

cssInterop(FlashList, {
  className: {
    target: "style"
  },
  contentContainerClassName: {
    target: "contentContainerStyle"
  },
  listFooterComponentClassName: {
    target: "ListFooterComponentStyle"
  },
  listHeaderComponentClassName: {
    target: "ListHeaderComponentStyle"
  }
});

// The keyboard-aware scroll view keeps the box you're typing in above the
// keyboard; it takes class names like React Native's own ScrollView.
cssInterop(KeyboardAwareScrollView, {
  className: {
    target: "style"
  },
  contentContainerClassName: {
    target: "contentContainerStyle"
  }
});

cssInterop(KeyboardAvoidingView, {
  className: {
    target: "style"
  }
});
