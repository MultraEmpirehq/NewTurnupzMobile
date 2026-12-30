import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef
} from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  View
} from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardAwareScrollViewProps
} from "react-native-keyboard-controller";

type TScrollTo = (node: View) => void;
const ScrollToContext = createContext<TScrollTo | null>(null);

/**
 * The scroll view for a form: keeps the box you're typing in above the
 * keyboard, and lets the form inside bring a field into view (useFirstError).
 */
export const FormScrollView = ({
  children,
  onScroll,
  ...props
}: KeyboardAwareScrollViewProps) => {
  const scroll = useRef<ScrollView>(null);
  const offset = useRef(0);
  const scrollTo = useCallback<TScrollTo>((node) => {
    const target = scroll.current;
    if (!target) return;
    // The scroll view is a native view underneath; its types leave this out.
    (target as unknown as View).measureInWindow((_x, top) =>
      node.measureInWindow((_nx, y) =>
        target.scrollTo({
          y: Math.max(offset.current + y - top - 24, 0),
          animated: true
        })
      )
    );
  }, []);
  const tracked = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = event.nativeEvent.contentOffset.y;
      onScroll?.(event);
    },
    [onScroll]
  );
  return (
    <ScrollToContext.Provider value={scrollTo}>
      <KeyboardAwareScrollView
        ref={scroll}
        bottomOffset={24}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        {...props}
        onScroll={tracked}
      >
        {children}
      </KeyboardAwareScrollView>
    </ScrollToContext.Provider>
  );
};

/**
 * For a form inside FormScrollView: wrap each field with `field(key)` as its
 * ref, in the order they show. After a failed save, `showFirst(errors)` scrolls
 * to the first field with an error, so the rest come into view as you scroll
 * back down.
 */
export const useFirstError = <K extends string>(order: readonly K[]) => {
  const scrollTo = useContext(ScrollToContext);
  const nodes = useRef(new Map<K, View | null>());
  const field = useCallback(
    (key: K) => (node: View | null) => {
      nodes.current.set(key, node);
    },
    []
  );
  const showFirst = useCallback(
    (errors: Partial<Record<string, unknown>>) => {
      const key = order.find((name) => !!errors[name]);
      const node = key && nodes.current.get(key);
      if (node && scrollTo) scrollTo(node);
    },
    [order, scrollTo]
  );
  return useMemo(() => ({ field, showFirst }), [field, showFirst]);
};
