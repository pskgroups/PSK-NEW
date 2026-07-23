import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";

export async function registerForPushNotificationsAsync() {
  console.log("Device.isDevice:", Device.isDevice);
  if (!Device.isDevice) {
    console.log("Must use physical device");
    return;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  const { status: existingStatus } =
    await Notifications.getPermissionsAsync();

  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    alert("Permission not granted for push notifications!");
    return;
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId;
    console.log("Project ID:", projectId);

 try {
  const token = (
    await Notifications.getExpoPushTokenAsync({
      projectId,
    })
  ).data;

  console.log("🔥 Expo Push Token:", token);

  return token;
} catch (err) {
  console.log("❌ Push token error:", err);
  return null;
}}