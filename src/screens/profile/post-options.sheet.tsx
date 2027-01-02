import React, { memo, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import SafeModal from "@/shared/components/modals/safe-modal";
import OverlayToast from "@/shared/components/status/toast/overlay-toast";
import TextComponent from "@/shared/components/text/text.component";
import { onError, onSuccess } from "@/shared/components/status/toast";
import { constructErrorMessage } from "@/api/functions";
import { BRAND } from "@/shared/utils/brand-colors";
import { TPost, usePostPrivacyActions } from "./posts-api";
import { useSheetPadding } from "@/shared/hooks/use-sheet-padding";

const Action = ({ label, onPress, danger, busy }: { label: string; onPress: () => void; danger?: boolean; busy?: boolean }) => (
  <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" className="flex-row items-center justify-between rounded-2xl bg-zinc-50 px-4 py-3.5">
    <TextComponent className="text-[15px] font-semibold" style={{ color: danger ? "#DC2626" : "#09090B" }}>{label}</TextComponent>
    {busy && <ActivityIndicator size="small" color={BRAND.blue} />}
  </Pressable>
);

/**
 * The ⋯ on someone else's post: mute their posts, or report it. (Your own
 * post's ⋯ opens Post settings, where Delete is.)
 */
const PostOptionsSheet = ({
  post,
  onClose,
  onReport,
  onGone
}: {
  post: TPost | null;
  onClose: () => void;
  onReport: (postId: string) => void;
  /** Its author muted: leave the viewer. */
  onGone: () => void;
}) => {
  const sheetPadding = useSheetPadding();
  const actions = usePostPrivacyActions();
  const [muting, setMuting] = useState(false);

  const mute = async () => {
    if (!post) return;
    setMuting(true);
    try {
      await actions.add("muted", post.author.id);
      onSuccess(`You won't see ${post.author.name}'s posts in your circles.`);
      onClose();
      onGone();
    } catch (error) {
      onError(constructErrorMessage(error as TApiErrorResponseType, "Couldn't mute them."));
    } finally {
      setMuting(false);
    }
  };

  return (
    <SafeModal visible={!!post} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40" onPress={onClose} />
      <View className="max-h-[80%] gap-2 rounded-t-3xl bg-white px-5 pt-5" style={sheetPadding}>
        <TextComponent className="mb-1 text-lg font-bold text-zinc-950">{post?.author.name}</TextComponent>
        <Action label={`Mute ${post?.author.name ?? "their"}'s posts`} busy={muting} onPress={() => void mute()} />
        <Action label="Report post" danger onPress={() => { if (post) { onClose(); onReport(post.id); } }} />
      </View>
      <OverlayToast />
    </SafeModal>
  );
};

export default memo(PostOptionsSheet);
