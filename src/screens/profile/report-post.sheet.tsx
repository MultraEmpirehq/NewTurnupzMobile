import ModalKeyboardAvoider from "@/shared/components/modals/modal-keyboard-avoider";
import OverlayToast from "@/shared/components/status/toast/overlay-toast";
import React, { memo, useEffect, useState } from "react";
import SafeModal from "@/shared/components/modals/safe-modal";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { TextInput } from "@/shared/components/text-input/text-input.component";
import TextComponent from "@/shared/components/text/text.component";
import { onError, onSuccess } from "@/shared/components/status/toast";
import { constructErrorMessage } from "@/api/functions";
import { POST_REPORT_REASONS, reportPost } from "./posts-api";
import { useSheetPadding } from "@/shared/hooks/use-sheet-padding";

/** Report a post: tick everything that's wrong. They never see who sent it. */
const ReportPostSheet = ({ postId, onClose }: { postId: string | null; onClose: () => void }) => {
  const sheetPadding = useSheetPadding();
  const [reasons, setReasons] = useState<string[]>([]);
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  useEffect(() => {
    setReasons([]);
    setDetails("");
  }, [postId]);
  const toggle = (value: string) =>
    setReasons((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  const needsDetails = reasons.includes("other");
  const canSend = reasons.length > 0 && (!needsDetails || !!details.trim()) && !sending;

  const send = async () => {
    if (!canSend || !postId) return;
    setSending(true);
    try {
      await reportPost(postId, { reasons, details: details.trim() || undefined });
      onSuccess("Thanks, we've got your report.");
      onClose();
    } catch (error) {
      onError(constructErrorMessage(error as TApiErrorResponseType, "We couldn't send your report. Please try again."));
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeModal visible={!!postId} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40" onPress={() => !sending && onClose()} />
      <ModalKeyboardAvoider className="max-h-[85%]">
        <View className="shrink rounded-t-3xl bg-white px-5 pt-5" style={sheetPadding}>
          <TextComponent className="text-lg font-bold text-zinc-950">Report this post</TextComponent>
          <TextComponent className="mt-1 text-sm text-zinc-500">
            Pick everything that's wrong. They won't see who sent it.
          </TextComponent>
          <ScrollView showsVerticalScrollIndicator={false} className="mt-4 shrink" keyboardShouldPersistTaps="handled">
            <View className="flex-row flex-wrap gap-2">
              {POST_REPORT_REASONS.map((option) => {
                const isSelected = reasons.includes(option.value);
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => toggle(option.value)}
                    className={
                      isSelected
                        ? "rounded-full border border-red-300 bg-red-50 px-3 py-2"
                        : "rounded-full border border-zinc-200 px-3 py-2"
                    }
                  >
                    <TextComponent className={isSelected ? "text-sm font-semibold text-red-700" : "text-sm font-semibold text-zinc-700"}>
                      {option.label}
                    </TextComponent>
                  </Pressable>
                );
              })}
            </View>
            <TextComponent className="mt-4 text-xs font-semibold text-zinc-600">
              {needsDetails ? "Details" : "Details (optional)"}
            </TextComponent>
            <TextInput
              value={details}
              onChangeText={setDetails}
              maxLength={500}
              multiline
              placeholder="Anything that helps us check."
              placeholderTextColor="#a1a1aa"
              className="mt-2 min-h-16 rounded-xl border border-zinc-200 p-3 text-sm text-zinc-950"
              textAlignVertical="top"
            />
          </ScrollView>
          <View className="mt-5 flex-row gap-3">
            <Pressable onPress={onClose} disabled={sending} className="h-12 flex-1 items-center justify-center rounded-lg border border-zinc-200">
              <TextComponent className="font-bold text-zinc-700">Cancel</TextComponent>
            </Pressable>
            <Pressable
              onPress={() => void send()}
              disabled={!canSend}
              className={canSend ? "h-12 flex-1 items-center justify-center rounded-lg bg-red-600" : "h-12 flex-1 items-center justify-center rounded-lg bg-red-300"}
            >
              {sending ? <ActivityIndicator color="#ffffff" /> : <TextComponent className="font-bold text-white">Send report</TextComponent>}
            </Pressable>
          </View>
        </View>
      </ModalKeyboardAvoider>
      <OverlayToast />
    </SafeModal>
  );
};

export default memo(ReportPostSheet);
