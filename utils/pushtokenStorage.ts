// utils/pushTokenStorage.ts

import AsyncStorage from "@react-native-async-storage/async-storage";

const PUSH_TOKEN_KEY = "EXPO_PUSH_TOKEN";
const PUSH_USER_KEY = "EXPO_PUSH_USER";
export const savePushToken = async (
  token: string,
  username: string
) => {
  await AsyncStorage.multiSet([
    [PUSH_TOKEN_KEY, token],
    [PUSH_USER_KEY, username],
  ]);
};

export const getPushToken = async () => {
  return AsyncStorage.getItem(PUSH_TOKEN_KEY);
};
export const getStoredPushUser = async () => {
  return AsyncStorage.getItem(PUSH_USER_KEY);
};

export const clearPushToken = async () => {
  console.log("🗑 Clearing stored push token");
  await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
};