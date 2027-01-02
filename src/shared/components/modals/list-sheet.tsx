import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { TextInput } from "@/shared/components/text-input/text-input.component";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SafeModal from "@/shared/components/modals/safe-modal";
import TextComponent from "@/shared/components/text/text.component";
import ModalKeyboardAvoider from "@/shared/components/modals/modal-keyboard-avoider";

export type TListSheetItem = {
  key: string;
  label: string;
  /** A second line: when, where. Searched too. */
  detail?: string;
  /** Items with the same group sit under one heading, in the order given. */
  group?: string;
  /** A short tag on the right: "Scanning now". */
  badge?: string;
};

/** A searchable list in a sheet: countries, banks, events at the door. */
const ListSheet = ({
  title,
  items,
  onPick,
  onClose,
  selectedKey
}: {
  title: string;
  items: TListSheetItem[] | null;
  onPick: (key: string) => void;
  onClose: () => void;
  selectedKey?: string | null;
}) => {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const shown = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (items ?? []).filter((item) => `${item.label} ${item.detail ?? ""}`.toLowerCase().includes(query));
  }, [items, search]);
  return (
    <SafeModal visible={!!items} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1" style={{ backgroundColor: "rgba(7,20,29,0.45)" }} onPress={onClose} accessibilityLabel="Close" />
      <ModalKeyboardAvoider className="max-h-[70%]">
      <View className="shrink rounded-t-3xl bg-white px-5 pt-4" style={{ paddingBottom: insets.bottom + 8 }}>
        <TextComponent className="text-xl font-extrabold text-zinc-950">{title}</TextComponent>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search"
          placeholderTextColor="#9aa5b1"
          className="mt-3 min-h-12 rounded-xl bg-[#f7f9fc] px-4 text-base text-black"
        />
        <ScrollView showsVerticalScrollIndicator={false} className="mt-2 shrink" keyboardShouldPersistTaps="handled">
          {shown.length === 0 && <TextComponent className="px-3 py-6 text-center text-sm text-zinc-500">Nothing matches that</TextComponent>}
          {shown.map((item, index) => (
            <React.Fragment key={item.key}>
              {!!item.group && item.group !== shown[index - 1]?.group && (
                <TextComponent className="px-3 pt-4 pb-1 text-xs font-bold text-zinc-500">{item.group}</TextComponent>
              )}
              <Pressable
                onPress={() => {
                  onPick(item.key);
                  setSearch("");
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: item.key === selectedKey }}
                className="flex-row items-center gap-3 rounded-xl px-3 py-3"
                style={item.key === selectedKey ? { backgroundColor: "#eef8ff" } : undefined}
              >
                <View className="flex-1">
                  <TextComponent numberOfLines={1} className="text-base text-zinc-950">
                    {item.label}
                  </TextComponent>
                  {!!item.detail && (
                    <TextComponent numberOfLines={1} className="text-xs text-zinc-500">
                      {item.detail}
                    </TextComponent>
                  )}
                </View>
                {!!item.badge && (
                  <TextComponent className="rounded-full bg-[#eef8ff] px-2 py-0.5 text-[11px] font-bold text-[#0284c7]">{item.badge}</TextComponent>
                )}
              </Pressable>
            </React.Fragment>
          ))}
        </ScrollView>
      </View>
      </ModalKeyboardAvoider>
    </SafeModal>
  );
};

export default ListSheet;
