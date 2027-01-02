import React, { memo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";
import SafeModal from "@/shared/components/modals/safe-modal";
import TextComponent from "@/shared/components/text/text.component";
import { onError, onSuccess } from "@/shared/components/status/toast";
import OverlayToast from "@/shared/components/status/toast/overlay-toast";
import { constructErrorMessage } from "@/api/functions";
import { BRAND } from "@/shared/utils/brand-colors";
import PostPrivacySheet from "./post-privacy.sheet";
import {
  deletePost,
  TPost,
  TPostCommenters,
  TPostList,
  TPostLists,
  usePostPrivacy,
  usePostPrivacyActions,
  useRefreshPosts
} from "./posts-api";

const PAGE = "#F7F8FB";

/** A page's top bar: back, and its title in the middle. */
const PageBar = ({ title, onBack }: { title: string; onBack: () => void }) => (
  <View className="h-14 flex-row items-center px-3">
    <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} className="size-10 items-center justify-center">
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path d="M15 5l-7 7 7 7" fill="none" stroke="#09090B" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
    <TextComponent className="flex-1 text-center text-[17px] font-bold text-zinc-950">{title}</TextComponent>
    <View className="size-10" />
  </View>
);


const Heading = ({ children }: { children: string }) => (
  <TextComponent className="px-5 pb-2 pt-6 text-xs font-bold uppercase tracking-wider" style={{ color: BRAND.blueDeep }}>
    {children}
  </TextComponent>
);

const Group = ({ children }: { children: React.ReactNode }) => <View className="overflow-hidden bg-white">{children}</View>;

const divider = (last?: boolean) => (last ? "" : "border-b border-black/5");

/** A row that opens a list. */
const ListRow = ({ title, hint, count, onPress, last }: { title: string; hint: string; count: number; onPress: () => void; last?: boolean }) => (
  <Pressable onPress={onPress} accessibilityRole="button" className={`flex-row items-center gap-3 px-5 py-3.5 ${divider(last)}`}>
    <View className="flex-1">
      <TextComponent className="text-[15px] text-zinc-950">{title}</TextComponent>
      <TextComponent className="text-[13px] text-zinc-500">{hint}</TextComponent>
    </View>
    {count > 0 && <TextComponent className="text-sm text-zinc-500">{count}</TextComponent>}
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path d="M9 5l7 7-7 7" fill="none" stroke="#A1A1AA" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  </Pressable>
);

/** One choice of several. */
const Choice = ({ title, hint, on, onPress, disabled, last }: { title: string; hint?: string; on: boolean; onPress: () => void; disabled?: boolean; last?: boolean }) => (
  <Pressable
    onPress={onPress}
    disabled={disabled || on}
    accessibilityRole="radio"
    accessibilityState={{ checked: on }}
    className={`flex-row items-center gap-3 px-5 py-3.5 ${divider(last)}`}
  >
    <View className="flex-1">
      <TextComponent className="text-[15px] text-zinc-950">{title}</TextComponent>
      {!!hint && <TextComponent className="text-[13px] text-zinc-500">{hint}</TextComponent>}
    </View>
    <View className="size-6 items-center justify-center rounded-full border-2" style={{ borderColor: on ? BRAND.blueDeep : "#D4D4D8" }}>
      {on && <View className="size-3 rounded-full" style={{ backgroundColor: BRAND.blueDeep }} />}
    </View>
  </Pressable>
);

const COMMENTERS: { value: TPostCommenters; title: string }[] = [
  { value: "everyone", title: "Everyone who can see them" },
  { value: "following", title: "People you follow" },
  { value: "off", title: "Off" }
];

/**
 * Your post settings in one place: who sees your posts, who's hidden from
 * them, your close friends, who you muted, and who can comment.
 */
const PostSettingsScreen = ({
  visible,
  onClose,
  post,
  onDeleted
}: {
  visible: boolean;
  onClose: () => void;
  /** Opened from one of your posts (its ⋯): a Delete for it at the bottom. */
  post?: TPost | null;
  onDeleted?: () => void;
}) => {
  const insets = useSafeAreaInsets();
  const refresh = useRefreshPosts(post?.author.username);
  const [deleting, setDeleting] = useState(false);
  const remove = async () => {
    if (!post) return;
    setDeleting(true);
    try {
      await deletePost(post.id);
      refresh();
      onSuccess("Post deleted.");
      onClose();
      onDeleted?.();
    } catch (error) {
      onError(constructErrorMessage(error as TApiErrorResponseType, "Couldn't delete it."));
    } finally {
      setDeleting(false);
    }
  };
  const privacy = usePostPrivacy(visible);
  const actions = usePostPrivacyActions();
  const [list, setList] = useState<TPostList | null>(null);
  const [busy, setBusy] = useState(false);
  const data = privacy.data;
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
  const audience = (value: TPostLists["audience"]) => void run(() => actions.setAudience(value));

  return (
    <SafeModal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1" style={{ backgroundColor: PAGE, paddingTop: insets.top }}>
        <PageBar title="Post settings" onBack={onClose} />
        {!data ? (
          privacy.isLoading ? (
            <ActivityIndicator color={BRAND.blue} className="mt-10" />
          ) : (
            <TextComponent className="p-8 text-center text-sm text-zinc-500">We couldn&apos;t load your settings.</TextComponent>
          )
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 + insets.bottom }}>
            <Heading>Who sees your posts</Heading>
            <Group>
              <Choice title="Followers" hint="Everyone who follows you" on={data.audience === "followers"} disabled={busy} onPress={() => audience("followers")} />
              <Choice title="Close friends only" hint="Only people you pick" on={data.audience === "close_friends"} disabled={busy} onPress={() => audience("close_friends")} last />
            </Group>

            <Heading>Privacy</Heading>
            <Group>
              <ListRow title="Hide posts from" hint="Who can't see your posts" count={data.hidden.length} onPress={() => setList("hidden")} />
              <ListRow title="Close friends" hint="Manage your close friends list" count={data.closeFriends.length} onPress={() => setList("close_friend")} />
              <ListRow title="Muted" hint="People whose posts you don't see" count={data.muted.length} onPress={() => setList("muted")} last />
            </Group>

            <Heading>Who can comment</Heading>
            <Group>
              {COMMENTERS.map((option, index) => (
                <Choice
                  key={option.value}
                  title={option.title}
                  on={(data.comments ?? "everyone") === option.value}
                  disabled={busy}
                  onPress={() => void run(() => actions.setComments(option.value))}
                  last={index === COMMENTERS.length - 1}
                />
              ))}
            </Group>

            {!!post && (
              <>
                <Heading>This post</Heading>
                <Group>
                  <Pressable
                    onPress={() => void remove()}
                    disabled={deleting}
                    accessibilityRole="button"
                    className="flex-row items-center justify-between px-5 py-4"
                  >
                    <TextComponent className="text-[15px] font-semibold" style={{ color: "#DC2626" }}>Delete post</TextComponent>
                    {deleting && <ActivityIndicator color={BRAND.blue} />}
                  </Pressable>
                </Group>
              </>
            )}
          </ScrollView>
        )}
      </View>
      <PostPrivacySheet visible={!!list} only={list ?? undefined} onClose={() => setList(null)} />
      <OverlayToast />
    </SafeModal>
  );
};

export default memo(PostSettingsScreen);
