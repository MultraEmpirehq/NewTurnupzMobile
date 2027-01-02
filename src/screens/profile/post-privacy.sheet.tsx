import React, { memo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { TextInput } from "@/shared/components/text-input/text-input.component";
import SafeModal from "@/shared/components/modals/safe-modal";
import ModalKeyboardAvoider from "@/shared/components/modals/modal-keyboard-avoider";
import OverlayToast from "@/shared/components/status/toast/overlay-toast";
import RoundAvatar from "@/shared/components/images/round-avatar.component";
import TextComponent from "@/shared/components/text/text.component";
import { onError } from "@/shared/components/status/toast";
import { constructErrorMessage } from "@/api/functions";
import { BRAND } from "@/shared/utils/brand-colors";
import { TPostList, TPostPerson, usePostPrivacy, usePostPrivacyActions, usePrivacyPeople } from "./posts-api";
import { useSheetPadding } from "@/shared/hooks/use-sheet-padding";

const LISTS: { list: TPostList; title: string; hint: string; empty: string }[] = [
  { list: "close_friend", title: "Close friends", hint: "See your posts when they're for close friends.", empty: "Nobody yet." },
  { list: "hidden", title: "Hidden from", hint: "Never see your posts, even if they follow you. They're not told.", empty: "Nobody hidden." },
  { list: "muted", title: "Muted", hint: "Their posts don't show in your circles. They're not told.", empty: "Nobody muted." }
];

const Row = ({ person, action, onPress, busy }: { person: TPostPerson; action: string; onPress: () => void; busy?: boolean }) => (
  <View className="flex-row items-center gap-3 py-2">
    <RoundAvatar uri={person.image} name={person.name} size={36} />
    <View className="flex-1">
      <TextComponent numberOfLines={1} className="text-[14px] font-semibold text-zinc-950">{person.name}</TextComponent>
      {!!person.username && <TextComponent className="text-xs text-zinc-500">@{person.username}</TextComponent>}
    </View>
    <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" className="rounded-full border border-zinc-200 px-3 py-1.5">
      <TextComponent className="text-xs font-bold" style={{ color: BRAND.blueDeep }}>{action}</TextComponent>
    </Pressable>
  </View>
);

/**
 * Who sees your posts: followers or close friends only, your close friends,
 * people you hide your posts from, and people whose posts you muted.
 */
const PostPrivacySheet = ({
  visible,
  onClose,
  only
}: {
  visible: boolean;
  onClose: () => void;
  /** Just this one list (from Post settings), without the rest. */
  only?: TPostList;
}) => {
  const sheetPadding = useSheetPadding();
  const privacy = usePostPrivacy(visible);
  const actions = usePostPrivacyActions();
  const [adding, setAdding] = useState<TPostList | null>(null);
  const [query, setQuery] = useState("");
  const people = usePrivacyPeople(query, !!adding);
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      onError(constructErrorMessage(error as TApiErrorResponseType, "Couldn't save that."));
    } finally {
      setBusy(false);
    }
  };
  const data = privacy.data;
  const onList = (list: TPostList) => (list === "close_friend" ? data?.closeFriends : list === "hidden" ? data?.hidden : data?.muted) ?? [];

  return (
    <SafeModal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40" onPress={onClose} />
      <ModalKeyboardAvoider className="max-h-[88%]">
        <View className="shrink rounded-t-3xl bg-white px-5 pt-5" style={sheetPadding}>
          {adding ? (
            <>
              <View className="flex-row items-center justify-between">
                <TextComponent className="text-lg font-bold text-zinc-950">
                  {adding === "close_friend" ? "Add close friends" : adding === "hidden" ? "Hide your posts from" : "Mute someone"}
                </TextComponent>
                <Pressable onPress={() => { setAdding(null); setQuery(""); }} hitSlop={8}>
                  <TextComponent className="text-sm font-bold" style={{ color: BRAND.blueDeep }}>Done</TextComponent>
                </Pressable>
              </View>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search people who follow you"
                placeholderTextColor="#a1a1aa"
                className="mt-3 min-h-11 rounded-xl border border-zinc-200 px-3 text-sm text-zinc-950"
                autoCorrect={false}
              />
              <ScrollView showsVerticalScrollIndicator={false} className="mt-2 shrink" keyboardShouldPersistTaps="handled">
                {people.isLoading ? (
                  <ActivityIndicator color={BRAND.blue} className="mt-6" />
                ) : (people.data ?? []).length === 0 ? (
                  <TextComponent className="mt-6 text-center text-sm text-zinc-500">No one found.</TextComponent>
                ) : (
                  (people.data ?? []).map((person) => {
                    const already = onList(adding).some((item) => item.id === person.id);
                    return (
                      <Row
                        key={person.id}
                        person={person}
                        action={already ? "Added" : "Add"}
                        busy={busy || already}
                        onPress={() => void run(() => actions.add(adding, person.id))}
                      />
                    );
                  })
                )}
              </ScrollView>
            </>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} className="shrink">
              {!only && (
              <>
              <TextComponent className="text-lg font-bold text-zinc-950">Who can see your posts</TextComponent>
              <View className="mt-3 flex-row gap-2">
                {(["followers", "close_friends"] as const).map((value) => {
                  const on = data?.audience === value;
                  return (
                    <Pressable
                      key={value}
                      onPress={() => void run(() => actions.setAudience(value))}
                      disabled={busy || on}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      className="flex-1 rounded-2xl border px-3 py-3"
                      style={{ borderColor: on ? BRAND.blueDeep : "#E4E4E7", backgroundColor: on ? BRAND.blueTint : "#fff" }}
                    >
                      <TextComponent className="text-sm font-bold text-zinc-950">{value === "followers" ? "Followers" : "Close friends"}</TextComponent>
                      <TextComponent className="mt-0.5 text-xs text-zinc-500">
                        {value === "followers" ? "Everyone who follows you" : "Only people you pick"}
                      </TextComponent>
                    </Pressable>
                  );
                })}
              </View>
              </>
              )}
              {privacy.isLoading && <ActivityIndicator color={BRAND.blue} className="mt-6" />}
              {LISTS.filter((section) => !only || section.list === only).map((section) => (
                <View key={section.list} className={only ? "" : "mt-6"}>
                  <View className="flex-row items-center justify-between">
                    <TextComponent className="text-[15px] font-bold text-zinc-950">{section.title}</TextComponent>
                    <Pressable onPress={() => setAdding(section.list)} hitSlop={8}>
                      <TextComponent className="text-sm font-bold" style={{ color: BRAND.blueDeep }}>Add</TextComponent>
                    </Pressable>
                  </View>
                  <TextComponent className="text-xs text-zinc-500">{section.hint}</TextComponent>
                  {onList(section.list).length === 0 ? (
                    <TextComponent className="mt-2 text-sm text-zinc-400">{section.empty}</TextComponent>
                  ) : (
                    onList(section.list).map((person) => (
                      <Row
                        key={person.id}
                        person={person}
                        action={section.list === "muted" ? "Unmute" : "Remove"}
                        busy={busy}
                        onPress={() => void run(() => actions.remove(section.list, person.id))}
                      />
                    ))
                  )}
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </ModalKeyboardAvoider>
      <OverlayToast />
    </SafeModal>
  );
};

export default memo(PostPrivacySheet);
