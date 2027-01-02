import OverlayToast from "@/shared/components/status/toast/overlay-toast";
import React, { memo, useEffect, useRef, useState } from "react";
import SafeModal from "@/shared/components/modals/safe-modal";
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  Switch,
  View
} from "react-native";
import TextComponent from "@/shared/components/text/text.component";
import { onError, onSuccess } from "@/shared/components/status/toast";
import { constructErrorMessage } from "@/api/functions";
import { BRAND } from "@/shared/utils/brand-colors";
import {
  TLiveUserTicket,
  TPrice,
  fetchOrder,
  useCreditBalance,
  useUpgradeCreditPreview,
  useFeatures,
  useTicketUpgrades,
  useUpgradeTickets
} from "./live-api";
import { useSheetPadding } from "@/shared/hooks/use-sheet-padding";

const INK = "#0b1d2a";

/** "₦7,000" in the option's currency (prices come in main units). */
const format = (like: TPrice, amount: number) =>
  new Intl.NumberFormat(like.currency?.locale || "en", {
    style: "currency",
    currency: like.currency?.code || "NGN"
  }).format(amount);

/**
 * Moves a ticket to a dearer type of the same event, paying the difference, the
 * same as on the web. Same code, nothing else to do; the API checks it all again.
 */
const UpgradeTicketSheet = ({
  ticket,
  onClose
}: {
  ticket: TLiveUserTicket | null;
  onClose: () => void;
}) => {
  const sheetPadding = useSheetPadding();
  const { data, isLoading, error } = useTicketUpgrades(ticket?.id);
  const upgrade = useUpgradeTickets();
  const { creditSpending } = useFeatures();
  const credits = useCreditBalance(!!ticket && creditSpending);
  const [picked, setPicked] = useState<string | null>(null);
  const [count, setCount] = useState(1);
  const [useCredit, setUseCredit] = useState(true);
  // Paying in the browser: checked again when they come back.
  const [awaiting, setAwaiting] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!ticket) {
      setPicked(null);
      setCount(1);
      setAwaiting(null);
    }
  }, [ticket]);

  const option =
    data?.options.find((item) => item.ticketId === picked) ?? data?.options[0];
  const together = data?.ticketIds ?? (ticket ? [ticket.id] : []);
  const most = option
    ? Math.max(
        1,
        Math.min(together.length, option.left, option.maxPerOrder ?? Infinity)
      )
    : 1;
  const quantity = Math.min(count, most);
  const total = option ? option.pay.amount * quantity : 0;
  const credit =
    credits.data?.find(
      (row) =>
        row.currency.toUpperCase() === option?.pay.currency?.code?.toUpperCase()
    )?.available.amount ?? 0;
  // This ticket first, then the others bought with it.
  const ids = ticket
    ? [ticket.id, ...together.filter((id) => id !== ticket.id)].slice(0, quantity)
    : [];
  // What credit pays is asked of the api, with checkout's own limits.
  const creditInPlay = creditSpending && useCredit && credit > 0 && total > 0 && !!option;
  const { data: creditPreview } = useUpgradeCreditPreview(
    creditInPlay && option ? { ticketIds: ids, toTicketId: option.ticketId } : null
  );
  const creditUsed = creditInPlay ? Math.min(creditPreview?.credit.amount ?? 0, total) : 0;
  const creditNote = creditInPlay ? creditPreview?.note ?? null : null;

  const finish = (name: string) => {
    onSuccess(`Upgraded to ${name}`);
    onClose();
  };

  const check = async (orderId: string) => {
    setChecking(true);
    try {
      const order = await fetchOrder(orderId);
      const status = order?.status?.toUpperCase();
      if (status === "COMPLETED") finish(option?.name ?? "your new ticket");
      else if (status === "REFUNDED" || status === "FAILED") {
        onError(order?.statusReason ?? "The upgrade didn't go through.");
        setAwaiting(null);
      }
    } catch {
      // Still on its way: they can check again.
    } finally {
      setChecking(false);
    }
  };

  const appState = useRef(AppState.currentState);
  useEffect(() => {
    if (!awaiting) return;
    const subscription = AppState.addEventListener("change", (next) => {
      if (appState.current.match(/inactive|background/) && next === "active")
        void check(awaiting);
      appState.current = next;
    });
    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awaiting]);

  const pay = async () => {
    if (!ticket || !option) return;
    try {
      const created = await upgrade.mutateAsync({
        ticketIds: ids,
        toTicketId: option.ticketId,
        ...(creditUsed > 0 ? { useCredit: true } : {})
      });
      if (!created?.orderId) throw new Error("No upgrade was started");
      if (created.redirectUrl) {
        setAwaiting(created.orderId);
        await Linking.openURL(created.redirectUrl);
        return;
      }
      await check(created.orderId);
    } catch (payError) {
      onError(
        constructErrorMessage(
          payError as TApiErrorResponseType,
          "We couldn't start your upgrade."
        )
      );
    }
  };

  const button = (
    label: string,
    onPress: () => void,
    busy = false,
    disabled = false
  ) => (
    <Pressable
      onPress={onPress}
      disabled={busy || disabled}
      accessibilityRole="button"
      className="mt-5 h-12 items-center justify-center rounded-full"
      style={{ backgroundColor: disabled ? "#d4d4d8" : BRAND.blue }}
    >
      {busy ? (
        <ActivityIndicator color="#ffffff" />
      ) : (
        <TextComponent className="font-bold text-white">{label}</TextComponent>
      )}
    </Pressable>
  );

  return (
    <SafeModal
      visible={!!ticket}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 bg-black/50"
        onPress={onClose}
        accessible={false}
      />
      <View className="rounded-t-3xl bg-white px-5 pt-5" style={sheetPadding}>
        <TextComponent className="text-lg font-bold" style={{ color: INK }}>
          Upgrade your ticket
        </TextComponent>
        <TextComponent className="mt-1 text-sm text-zinc-500">
          Pay the difference and your ticket moves up. Same code, nothing else
          to do.
        </TextComponent>

        {awaiting ? (
          <>
            <TextComponent
              className="mt-5 text-center font-semibold"
              style={{ color: INK }}
            >
              Finish paying in your browser, then come back.
            </TextComponent>
            {button(
              "I've paid, check now",
              () => void check(awaiting),
              checking
            )}
          </>
        ) : isLoading ? (
          <ActivityIndicator className="mt-6" color={BRAND.blue} />
        ) : error || !data ? (
          <TextComponent className="mt-5 text-sm text-zinc-600">
            {constructErrorMessage(
              error as TApiErrorResponseType,
              "We couldn't load upgrades. Try again."
            )}
          </TextComponent>
        ) : !data.eligible || !option ? (
          <TextComponent className="mt-5 text-sm text-zinc-600">
            {data.reason ?? "There's nothing to upgrade to right now."}
          </TextComponent>
        ) : (
          <>
            <View className="mt-4 gap-2" accessibilityRole="radiogroup">
              {data.options.map((item) => {
                const active = item.ticketId === option.ticketId;
                return (
                  <Pressable
                    key={item.ticketId}
                    onPress={() => setPicked(item.ticketId)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    className="flex-row items-center justify-between gap-3 rounded-2xl border px-4 py-3"
                    style={{
                      borderColor: active ? BRAND.blueDeep : "#e4e4e7",
                      backgroundColor: active ? "#EEF6FF" : "#ffffff"
                    }}
                  >
                    <View className="flex-1">
                      <TextComponent
                        numberOfLines={1}
                        className="font-semibold"
                        style={{ color: INK }}
                      >
                        {item.name}
                      </TextComponent>
                      <TextComponent className="text-xs text-zinc-500">
                        {item.left <= 10
                          ? `Only ${item.left} left`
                          : `${item.price.formatted?.withCurrency ?? ""} ticket`}
                      </TextComponent>
                    </View>
                    <TextComponent className="font-bold" style={{ color: INK }}>
                      +
                      {item.pay.formatted?.withCurrency ??
                        format(item.pay, item.pay.amount)}
                    </TextComponent>
                  </Pressable>
                );
              })}
            </View>

            {most > 1 && (
              <View className="mt-4 flex-row items-center justify-between">
                <TextComponent
                  className="text-sm font-semibold"
                  style={{ color: INK }}
                >
                  How many of your tickets?
                </TextComponent>
                <View className="flex-row items-center gap-4">
                  {[-1, 0, 1].map((step) =>
                    step === 0 ? (
                      <TextComponent
                        key="count"
                        className="w-5 text-center font-semibold"
                        style={{ color: INK }}
                      >
                        {quantity}
                      </TextComponent>
                    ) : (
                      <Pressable
                        key={step}
                        onPress={() =>
                          setCount(Math.max(1, Math.min(most, quantity + step)))
                        }
                        disabled={step < 0 ? quantity <= 1 : quantity >= most}
                        accessibilityRole="button"
                        accessibilityLabel={step < 0 ? "Fewer" : "More"}
                        className="size-9 items-center justify-center rounded-full border border-zinc-200"
                      >
                        <TextComponent
                          allowFontScaling={false}
                          className="text-lg font-bold"
                          style={{ color: INK }}
                        >
                          {step < 0 ? "−" : "+"}
                        </TextComponent>
                      </Pressable>
                    )
                  )}
                </View>
              </View>
            )}

            {creditSpending && credit > 0 && (
              <View className="mt-4 flex-row items-center justify-between rounded-xl bg-zinc-50 p-3">
                <View>
                  <TextComponent
                    className="text-sm font-semibold"
                    style={{ color: INK }}
                  >
                    Use Turnupz Credit
                  </TextComponent>
                  <TextComponent className="text-xs text-zinc-500">
                    {format(option.pay, credit)} available
                  </TextComponent>
                </View>
                <Switch
                  value={useCredit}
                  onValueChange={setUseCredit}
                  accessibilityLabel="Use Turnupz Credit"
                />
              </View>
            )}

            {!!creditNote && (
              <TextComponent className="mt-2 text-xs text-zinc-500">{creditNote}</TextComponent>
            )}

            {button(
              total - creditUsed > 0
                ? `Pay ${format(option.pay, total - creditUsed)}`
                : "Upgrade with credit",
              () => void pay(),
              upgrade.isPending || checking
            )}
          </>
        )}
      </View>
      <OverlayToast />
    </SafeModal>
  );
};

export default memo(UpgradeTicketSheet);
