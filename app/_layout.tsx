import { Stack, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { StyleSheet, AppState } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { AmountConfigProvider } from "../context/AmountConfigContext";
import { UserProvider } from "../context/UserContext";
import "../styles/globals.css";
import * as Notifications from "expo-notifications";
import { handleIncomingNotification } from "@/services/HandleincomingNotification";
import NetworkStatusIndicator from "@/components/ui/NetworkStatusIndicator";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getTokens, isTokenExpired } from "@/utils/storage";
import { getRouteFromData } from "@/utils/notificationRoutes";

// Notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  const router = useRouter();

 useEffect(() => {
  const extractData = (content: any) => {
    try {
      if (content?.data && typeof content.data === "object") {
        return content.data;
      }

      if (content?.dataString) {
        return JSON.parse(content.dataString);
      }
    } catch (e) {
      console.log("Parse error:", e);
    }

    return {};
  };

  // ✅ FOREGROUND RECEIVE
  const foregroundSub =
    Notifications.addNotificationReceivedListener(
      async notification => {
        await handleIncomingNotification(notification);
      }
    );

  // ✅ USER CLICKED NOTIFICATION
  const responseSub =
    Notifications.addNotificationResponseReceivedListener(
      async response => {

        const data = extractData(
          response.notification.request.content
        );

        const route = getRouteFromData(data);

        if (!route) return;

        console.log("👉 Notification clicked");

        // ✅ CLEAR OLD ROUTE
        await AsyncStorage.removeItem(
          "NOTIFICATION_ROUTE"
        );

        // ✅ MARK READ
        await handleIncomingNotification(
          response.notification,
          true
        );

        const tokens = await getTokens();

        const isLoggedIn =
          tokens &&
          !isTokenExpired(tokens.expiresAt);

        if (isLoggedIn) {
          router.replace(route as any);
        } else {

          // ✅ SAVE ONLY WHEN LOGIN REQUIRED
          await AsyncStorage.setItem(
            "NOTIFICATION_ROUTE",
            JSON.stringify(route)
          );

          router.replace("/(auth)/LoginScreen");
        }

        // ✅ IMPORTANT
        await Notifications.clearLastNotificationResponseAsync();
      }
    );

  // ✅ COLD START
  const checkInitialNotification = async () => {

    const res =
      await Notifications.getLastNotificationResponseAsync();

    if (!res) return;

    const data = extractData(
      res.notification.request.content
    );

    const route = getRouteFromData(data);

    if (!route) return;

    console.log("🚀 Cold start notification");

    const tokens = await getTokens();

    const isLoggedIn =
      tokens &&
      !isTokenExpired(tokens.expiresAt);

    if (isLoggedIn) {

      // ✅ DIRECT NAVIGATION
      router.replace(route as any);

    } else {

      // ✅ SAVE ONLY FOR LOGIN FLOW
      await AsyncStorage.setItem(
        "NOTIFICATION_ROUTE",
        JSON.stringify(route)
      );

      router.replace("/(auth)/LoginScreen");
    }

    // ✅ VERY IMPORTANT
    await Notifications.clearLastNotificationResponseAsync();
  };

  checkInitialNotification();

  return () => {
    foregroundSub.remove();
    responseSub.remove();
  };

}, []);
  useEffect(() => {
    const clearStaleRoute = async () => {
      const res = await Notifications.getLastNotificationResponseAsync();

      // 👉 If app NOT opened from notification
    
    };

    clearStaleRoute();
  }, []);

  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <UserProvider>
          <AmountConfigProvider>
            <SafeAreaView style={styles.safeArea}>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="index" />
              </Stack>
              <NetworkStatusIndicator />
            </SafeAreaView>
          </AmountConfigProvider>
        </UserProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#004080" },
});