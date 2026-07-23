import AsyncStorage from "@react-native-async-storage/async-storage";
import { insertByKey, updateByKey } from "./sqlitedb/db";
import { emitSyncEvent } from "@/utils/syncemitter";
import { getRouteFromData } from "@/utils/notificationRoutes";

export async function handleIncomingNotification(
  payload: any,
  openedFromTap: boolean = false // ✅ NEW FLAG
) {
  if (!payload) return;

  const content = payload?.request?.content || payload?.content || payload;

  console.log("Notification content:", content);

  let data: any = {};

  try {
    if (content?.data && typeof content.data === "object") {
      data = content.data;
    } else if (content?.dataString) {
      data = JSON.parse(content.dataString);
    }
  } catch (e) {
    console.log("Parse error:", e);
  }

  const masterId =
    data.recordId ||
    data.dpbasicId ||
    data.DPBASICID ||
    data.expenseId;

  if (!masterId) return;

  const notificationId = data.id || Date.now().toString();

  // ✅ SAVE TO SQLITE
  await insertByKey("insert_mobile_notification", [
    notificationId,

    openedFromTap ? "true" : "false", // ✅ IS_READ
    openedFromTap ? new Date().toISOString() : null, // ✅ READ_TIME

    "false",
    null,

    data.message || "",
    data.dueDate || null,
    data.type || "task",
    data.allocationTo || null,
    data.projId || null,
    data.billNo || null,
    data.billAmount || null,
    data.createdBy || null,
    data.createdOn || new Date().toISOString(),
    "false",

    masterId,
    "0",
    null
  ]);

  emitSyncEvent();

  console.log("📥 Notification saved to DB");

  // ✅ ONLY SAVE ROUTE IF NOT OPENED
  if (!openedFromTap) {
    const route = getRouteFromData(data);

    if (route) {
      await AsyncStorage.setItem(
        "NOTIFICATION_ROUTE",
        JSON.stringify(route)
      );
    }
  }
}