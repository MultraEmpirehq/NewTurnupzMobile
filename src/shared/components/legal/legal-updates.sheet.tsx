import React, { memo, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SafeModal from "@/shared/components/modals/safe-modal";
import TextComponent from "@/shared/components/text/text.component";
import { onError, onSuccess } from "@/shared/components/status/toast";
import { constructErrorMessage } from "@/api/functions";
import { getData, postData } from "@/api";
import { BRAND } from "@/shared/utils/brand-colors";
import { webUrl } from "@/screens/organiser/web-only.sheet";

type TPendingLegal = {
  versionId: string;
  slug: string;
  title: string;
  version: number;
  changeSummary: string | null;
  effectiveAt: string | null;
  inEffect: boolean;
};

/** The website address of a legal document (three keep their old ones). */
export const legalPath = (slug: string) =>
  ["terms", "privacy-policy", "cookie-policy"].includes(slug) ? `/${slug}` : `/legal/${slug}`;

const PENDING_KEY = ["legal-pending"];

const day = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/**
 * "We've updated our terms": what changed in each, a link to read it, and
 * Accept. "Later" puts it off until the app next opens.
 */
const LegalUpdatesSheet = () => {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [later, setLater] = useState(false);
  const { data: pending = [] } = useQuery({
    queryKey: PENDING_KEY,
    staleTime: 10 * 60_000,
    queryFn: async () => (await getData<TPendingLegal[]>("/legal/me/pending")).data?.data ?? [],
  });
  const accept = useMutation({
    mutationFn: async (versionIds: string[]) =>
      (await postData<{ versionIds: string[] }, TPendingLegal[]>("/legal/me/accept", { versionIds })).data?.data ?? [],
    onSuccess: (left) => {
      queryClient.setQueryData(PENDING_KEY, left);
      onSuccess("Thanks. You're all set.");
    },
    onError: (error) => onError(constructErrorMessage(error as never, "Couldn't save that. Try again.")),
  });

  const open = pending.length > 0 && !later;
  const read = (item: TPendingLegal) =>
    void Linking.openURL(webUrl(legalPath(item.slug) + (item.inEffect ? "" : `?version=${item.version}`))).catch(() =>
      onError("We couldn't open the website."),
    );

  return (
    <SafeModal visible={open} transparent animationType="slide" onRequestClose={() => setLater(true)}>
      <Pressable className="flex-1" style={{ backgroundColor: "rgba(7,20,29,0.45)" }} onPress={() => setLater(true)} accessibilityLabel="Later" />
      <View className="max-h-[80%] rounded-t-3xl bg-white px-5 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
        <View className="mb-4 h-1 w-10 self-center rounded-full bg-zinc-200" />
        <TextComponent className="text-xl font-extrabold text-zinc-950">We&apos;ve updated our terms</TextComponent>
        <TextComponent className="mt-1 text-sm leading-5 text-zinc-600">Have a look, then accept to carry on.</TextComponent>
        <ScrollView showsVerticalScrollIndicator={false} className="mt-4" contentContainerStyle={{ gap: 10 }}>
          {pending.map((item) => (
            <View key={item.versionId} className="rounded-2xl border border-zinc-200 p-4">
              <View className="flex-row items-start justify-between gap-3">
                <TextComponent className="flex-1 text-[15px] font-bold text-zinc-950">{item.title}</TextComponent>
                <Pressable onPress={() => read(item)} accessibilityRole="link" hitSlop={8}>
                  <TextComponent className="text-[13px] font-bold" style={{ color: BRAND.blueDeep }}>
                    Read
                  </TextComponent>
                </Pressable>
              </View>
              {!!item.changeSummary && (
                <TextComponent className="mt-1 text-sm leading-5 text-zinc-600">{item.changeSummary}</TextComponent>
              )}
              {!!item.effectiveAt && (
                <TextComponent className="mt-1 text-xs text-zinc-500">
                  {item.inEffect ? "In effect from" : "From"} {day(item.effectiveAt)}
                </TextComponent>
              )}
            </View>
          ))}
        </ScrollView>
        <Pressable
          onPress={() => accept.mutate(pending.map((item) => item.versionId))}
          disabled={accept.isPending}
          accessibilityRole="button"
          className="mt-5 h-12 items-center justify-center rounded-full"
          style={{ backgroundColor: BRAND.ink }}
        >
          {accept.isPending ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <TextComponent className="text-[15px] font-bold text-white">I accept</TextComponent>
          )}
        </Pressable>
        <Pressable onPress={() => setLater(true)} accessibilityRole="button" className="mt-2 h-11 items-center justify-center">
          <TextComponent className="text-sm font-bold text-zinc-950">Later</TextComponent>
        </Pressable>
      </View>
    </SafeModal>
  );
};

export default memo(LegalUpdatesSheet);
