import React, { memo } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";
import { formatDistanceToNowStrict } from "date-fns";
import SafeModal from "@/shared/components/modals/safe-modal";
import RoundAvatar from "@/shared/components/images/round-avatar.component";
import TextComponent from "@/shared/components/text/text.component";
import { BRAND } from "@/shared/utils/brand-colors";
import { usePostViewers } from "./posts-api";

const HEART = "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z";

/**
 * Who saw your post, sliding up over it: newest first, with a heart on the
 * people who liked it. Only ever for your own posts.
 */
const PostViewersSheet = ({
  postId,
  onClose,
  onOpenPerson
}: {
  postId: string | null;
  onClose: () => void;
  onOpenPerson?: (username: string) => void;
}) => {
  const insets = useSafeAreaInsets();
  const viewers = usePostViewers(postId);
  const people = viewers.data?.people ?? [];
  return (
    <SafeModal visible={!!postId} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40" onPress={onClose} accessibilityLabel="Close" />
      <View className="max-h-[70%] rounded-t-3xl bg-white pt-3" style={{ paddingBottom: 16 + insets.bottom }}>
        <View className="mb-3 h-1 w-10 self-center rounded-full bg-zinc-200" />
        <View className="flex-row items-baseline justify-between px-5 pb-2">
          <TextComponent className="text-lg font-bold text-zinc-950">Viewers</TextComponent>
          <TextComponent className="text-sm text-zinc-500">
            {viewers.data?.views ?? 0} seen{viewers.data?.likes ? ` · ${viewers.data.likes} liked` : ""}
          </TextComponent>
        </View>
        {viewers.isLoading ? (
          <ActivityIndicator color={BRAND.blue} className="my-8" />
        ) : people.length === 0 ? (
          <TextComponent className="px-5 py-6 text-sm text-zinc-500">Nobody yet. People who open it show here.</TextComponent>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {people.map((person) => (
              <Pressable
                key={person.id}
                onPress={person.username && onOpenPerson ? () => onOpenPerson(person.username!) : undefined}
                disabled={!person.username || !onOpenPerson}
                accessibilityRole="button"
                className="flex-row items-center gap-3 px-5 py-2.5"
              >
                <View>
                  <RoundAvatar uri={person.image} name={person.name} size={44} />
                  {person.liked && (
                    // Liked it.
                    <View className="absolute -bottom-0.5 -right-0.5 size-5 items-center justify-center rounded-full border-2 border-white" style={{ backgroundColor: BRAND.blueDeep }}>
                      <Svg width={10} height={10} viewBox="0 0 24 24">
                        <Path d={HEART} fill="#FFFFFF" />
                      </Svg>
                    </View>
                  )}
                </View>
                <View className="flex-1">
                  <TextComponent numberOfLines={1} className="text-[14px] font-semibold text-zinc-950">{person.name}</TextComponent>
                  {!!person.username && <TextComponent numberOfLines={1} className="text-xs text-zinc-500">@{person.username}</TextComponent>}
                </View>
                <TextComponent className="text-xs text-zinc-400">{formatDistanceToNowStrict(new Date(person.at), { addSuffix: true })}</TextComponent>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
    </SafeModal>
  );
};

export default memo(PostViewersSheet);
