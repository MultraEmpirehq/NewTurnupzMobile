import { isTwoFactorChallenge } from "@/shared/utils/trusted-device";
import React, { memo, useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { postData } from "@/api";

/**
 * "Continue with Apple" on iPhone, in Apple's own button. Apple's sheet gives
 * an identity token (for the app's bundle ID, the audience the backend checks)
 * and a one-time authorization code, which the backend keeps so deleting the
 * account can revoke it. Apple only shares the name the first time, so it's
 * sent along.
 */

type TSocialAuthResponse = {
  accessToken?: string;
  twoFactorRequired?: boolean;
  challenge?: string;
};

type TSocialBody = {
  provider: "APPLE";
  idToken: string;
  authorizationCode?: string;
  firstName?: string;
  lastName?: string;
};

type TAppleSignInButtonProps = {
  /** Called with the Turnupz access token once the exchange succeeds. */
  onToken: (accessToken: string) => Promise<void> | void;
  /** Two-factor is on: ask for the code with this challenge. */
  onChallenge?: (challenge: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
};

// Loaded only on iOS, so Android never touches the native module.
const loadApple = () =>
  require("expo-apple-authentication") as typeof import("expo-apple-authentication");

const AppleSignInButton: React.FC<TAppleSignInButtonProps> = ({
  onToken,
  onChallenge,
  onError,
  disabled
}) => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    loadApple()
      .isAvailableAsync()
      .then(setIsAvailable)
      .catch(() => setIsAvailable(false));
  }, []);

  const signIn = useCallback(async () => {
    if (disabled || isBusy) return;
    setIsBusy(true);
    const Apple = loadApple();
    try {
      const credential = await Apple.signInAsync({
        requestedScopes: [
          Apple.AppleAuthenticationScope.FULL_NAME,
          Apple.AppleAuthenticationScope.EMAIL
        ]
      });
      if (!credential.identityToken) {
        onError("Apple didn't return a sign-in token. Please try again.");
        return;
      }
      const { data } = await postData<TSocialBody, TSocialAuthResponse>(
        "/auth/social",
        {
          provider: "APPLE",
          idToken: credential.identityToken,
          authorizationCode: credential.authorizationCode ?? undefined,
          firstName: credential.fullName?.givenName ?? undefined,
          lastName: credential.fullName?.familyName ?? undefined
        }
      );
      if (isTwoFactorChallenge(data?.data)) {
        onChallenge?.(data.data.challenge);
        return;
      }
      const accessToken = data?.data?.accessToken;
      if (!accessToken) {
        onError("We couldn't sign you in with Apple. Please try again.");
        return;
      }
      await onToken(accessToken.replace(/^Bearer\s+/i, ""));
    } catch (error) {
      // Closing Apple's sheet isn't an error.
      if ((error as { code?: string })?.code === "ERR_REQUEST_CANCELED") return;
      onError("We couldn't sign you in with Apple. Please try again.");
    } finally {
      setIsBusy(false);
    }
  }, [disabled, isBusy, onError, onToken, onChallenge]);

  if (!isAvailable) return null;
  const Apple = loadApple();

  return (
    <View style={{ opacity: disabled ? 0.6 : 1 }}>
      {isBusy ? (
        <View className="h-12 items-center justify-center rounded-full bg-black">
          <ActivityIndicator color="#ffffff" />
        </View>
      ) : (
        <Apple.AppleAuthenticationButton
          buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={Apple.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={24}
          style={{ height: 48, width: "100%" }}
          onPress={() => void signIn()}
        />
      )}
    </View>
  );
};

export default memo(AppleSignInButton);
