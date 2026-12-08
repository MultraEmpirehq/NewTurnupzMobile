import React, { memo, useState } from "react";
import { Pressable, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import CustomImage from "@/shared/components/images/custom-image/custom-image.component";
import TextComponent from "@/shared/components/text/text.component";
import { onError, onSuccess } from "@/shared/components/status/toast";
import { constructErrorMessage } from "@/api/functions";
import { BRAND } from "@/shared/utils/brand-colors";
import { formatEventClock, formatEventDay } from "@/shared/utils/event-time";
import { TChatTicketTransfer, useAcceptTransfer, useDeclineTransfer } from "./live-api";

const STATUS: Record<TChatTicketTransfer["status"], string> = {
  pending: "",
  accepted: "Accepted",
  declined: "Declined",
  cancelled: "Taken back",
  lapsed: "Not accepted before the event ended"
};

/**
 * A ticket sent in a chat. The person it's for accepts or declines it right
 * here; the sender sees whether they have. The web shows the same card.
 */
const TicketTransferCard = ({ transfer, myId }: { transfer: TChatTicketTransfer; myId?: string }) => {
  const queryClient = useQueryClient();
  const accept = useAcceptTransfer();
  const decline = useDeclineTransfer();
  // What was just done here, before the chat reloads with it.
  const [done, setDone] = useState<TChatTicketTransfer["status"] | null>(null);
  const status = done ?? transfer.status;
  const forMe = !!myId && transfer.toUserId === myId;
  const busy = accept.isPending || decline.isPending;
  const act = (action: "accepted" | "declined") =>
    (action === "accepted" ? accept : decline).mutate(transfer.transferId, {
      onSuccess: () => {
        setDone(action);
        void queryClient.invalidateQueries({ queryKey: ["live-chat-messages"] });
        onSuccess(action === "accepted" ? "It's in your tickets." : "Sent back to them.");
      },
      onError: (error) => onError(constructErrorMessage(error as TApiErrorResponseType, "Couldn't do that. Try again."))
    });

  return (
    <View className="w-60 overflow-hidden rounded-2xl border border-black/5 bg-white">
      <View className="h-24 w-full" style={{ backgroundColor: BRAND.blueTint }}>
        {!!transfer.image && (
          <CustomImage className="size-full" imageClassName="size-full" source={{ uri: transfer.image }} contentFit="cover" />
        )}
        <View className="absolute left-2 top-2 rounded-full bg-white/90 px-2.5 py-1">
          <TextComponent className="text-[11px] font-bold text-zinc-900">{transfer.ticketName}</TextComponent>
        </View>
      </View>
      <View className="gap-0.5 px-3 py-2.5">
        <TextComponent numberOfLines={2} className="text-sm font-bold text-zinc-950">{transfer.eventName}</TextComponent>
        {!!transfer.eventDate && (
          <TextComponent numberOfLines={1} className="text-xs text-zinc-500">
            {formatEventDay(transfer.eventDate, transfer.timezone ?? undefined, { withYear: false })} ·{" "}
            {formatEventClock(transfer.eventDate, transfer.timezone ?? undefined)}
          </TextComponent>
        )}
        {status === "pending" ? (
          forMe ? (
            <View className="flex-row gap-2 pt-2">
              <Pressable
                onPress={() => act("accepted")}
                disabled={busy}
                accessibilityRole="button"
                className="h-10 flex-1 items-center justify-center rounded-full"
                style={{ backgroundColor: BRAND.blueDeep, opacity: busy ? 0.6 : 1 }}
              >
                <TextComponent className="text-sm font-bold text-white">Accept</TextComponent>
              </Pressable>
              <Pressable
                onPress={() => act("declined")}
                disabled={busy}
                accessibilityRole="button"
                className="h-10 flex-1 items-center justify-center rounded-full border border-zinc-200"
                style={{ opacity: busy ? 0.6 : 1 }}
              >
                <TextComponent className="text-sm font-bold text-zinc-700">Decline</TextComponent>
              </Pressable>
            </View>
          ) : (
            <TextComponent className="pt-1 text-xs font-bold" style={{ color: BRAND.blueDeep }}>Waiting for them to accept</TextComponent>
          )
        ) : (
          <TextComponent className="pt-1 text-xs font-bold" style={{ color: BRAND.blueDeep }}>{STATUS[status]}</TextComponent>
        )}
      </View>
    </View>
  );
};

export default memo(TicketTransferCard);
