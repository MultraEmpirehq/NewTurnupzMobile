import React, { memo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { postData } from "@/api";
import { constructErrorMessage } from "@/api/functions";
import TextComponent from "@/shared/components/text/text.component";
import { onError, onSuccess } from "@/shared/components/status/toast";
import { BRAND } from "@/shared/utils/brand-colors";
import useUserStore from "@/shared/stores/user.store";

type TRefundChoice = {
  id?: string;
  choiceUntil?: string | null;
  /** "Credit is in naira, so it's only for events in Nigeria." */
  creditOnlyFor?: string | null;
  toCard: { amount: number; currency?: { code?: string }; formatted?: { withCurrency?: string } };
};

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/**
 * Card or credit, while they can still choose; the same as on the website.
 * Credit is ready at once and doesn't expire. Undecided, it goes to the card.
 */
const RefundChoice = ({ refund }: { refund: TRefundChoice }) => {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<"card" | "credit" | null>(null);
  const ownCurrency = useUserStore((state) => state.user?.platformCurrency);
  if (!refund.id || !refund.choiceUntil) return null;
  const amount = refund.toCard.formatted?.withCurrency ?? "";
  // Bought from abroad (their own currency is another): say where credit works.
  const onlyFor =
    refund.creditOnlyFor && ownCurrency?.toUpperCase() !== refund.toCard.currency?.code?.toUpperCase()
      ? refund.creditOnlyFor
      : null;

  const choose = async (choice: "card" | "credit") => {
    setBusy(choice);
    try {
      await postData(`/refunds/${refund.id}/choice`, { choice });
      onSuccess(choice === "credit" ? `${amount} added to your Turnupz Credit` : `${amount} is on its way to your card`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-orders"] }),
        queryClient.invalidateQueries({ queryKey: ["credit"] })
      ]);
    } catch (error) {
      onError(constructErrorMessage(error as TApiErrorResponseType, "Couldn't save that. Try again."));
    } finally {
      setBusy(null);
    }
  };

  const takeCredit = () =>
    Alert.alert(
      `Take ${amount} as credit?`,
      `It's ready now for your next tickets and doesn't expire.${onlyFor ? ` ${onlyFor}` : ""} You can't switch it back to your card after.`,
      [
        { text: "Back", style: "cancel" },
        { text: "Take credit", onPress: () => void choose("credit") }
      ]
    );

  const option = (key: "card" | "credit", title: string, note: string, onPress: () => void) => (
    <Pressable
      key={key}
      onPress={onPress}
      disabled={!!busy}
      accessibilityRole="button"
      className="flex-1 rounded-xl border border-zinc-200 bg-white p-3"
      style={{ opacity: busy && busy !== key ? 0.5 : 1 }}
    >
      {busy === key ? (
        <ActivityIndicator color={BRAND.blue} />
      ) : (
        <>
          <TextComponent className="text-sm font-bold text-zinc-950">{title}</TextComponent>
          <TextComponent className="text-[11px] text-zinc-500">{note}</TextComponent>
        </>
      )}
    </Pressable>
  );

  return (
    <View className="gap-2 rounded-2xl p-3" style={{ backgroundColor: "#eef8ff" }}>
      <TextComponent className="text-sm font-bold text-zinc-950">How do you want your {amount}?</TextComponent>
      <TextComponent className="text-xs text-zinc-600">
        Pick by {when(refund.choiceUntil)}. {"If you don't, it goes to your card."}
      </TextComponent>
      <View className="flex-row gap-2">
        {option("card", "Back to my card", "In 5–10 working days", () => void choose("card"))}
        {option("credit", "Turnupz Credit", "Ready now · doesn't expire", takeCredit)}
      </View>
      {onlyFor ? <TextComponent className="text-xs text-zinc-600">{onlyFor}</TextComponent> : null}
    </View>
  );
};

export default memo(RefundChoice);
