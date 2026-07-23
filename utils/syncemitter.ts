import { DeviceEventEmitter } from "react-native";

export const emitSyncEvent = () => {
  DeviceEventEmitter.emit("DB_SYNC");
};

export const listenSyncEvent = (callback: () => void) => {
  const sub = DeviceEventEmitter.addListener("DB_SYNC", callback);

  return () => sub.remove(); // important cleanup
};