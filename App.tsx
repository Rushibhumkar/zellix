import { queueLeadClaimReminder } from "./utils/leadClaimReminderNotification";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { queueMeetingNotification } from "./utils/meetingNotification";
import * as Device from "expo-device";
import { isRunningInExpoGo } from "expo";
import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { Provider } from "react-redux";
import StackNavigation, { navigate } from "./navigation/StackNavigation";
import store from "./redux/store";
import { getData, getDataJson, storeData } from "./hooks/useAsyncStorage";
import { Root as PopupRootProvider } from "react-native-popup-confirm-toast";
import "react-native-get-random-values";
import UpdateChecker from "./myComponents/UpdateChecker/UpdateChecker";
import { LogBox } from "react-native";
import { ToastProvider } from "react-native-toast-notifications";
import { ModalPortal } from "react-native-modals";
import { BackHandler } from "react-native";
import { myConsole } from "./hooks/useConsole";
import * as Updates from "expo-updates";
import GlobalPopupManager from "./myComponents/GlobalPopup/GlobalPopupManager";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AppInstructionPopup from "./myComponents/AppInstruction/AppInstructionPopup";

type NotificationsModule = typeof import("expo-notifications");

const isAndroidExpoGo = Platform.OS === "android" && isRunningInExpoGo();
const Notifications: NotificationsModule | null = isAndroidExpoGo
  ? null
  : require("expo-notifications");

if (!BackHandler.removeEventListener) {
  BackHandler.removeEventListener = (type, handler) => true;
}

Notifications?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const queryClient = new QueryClient();

export default function App() {
  if (Platform.OS === "android") {
    const originalFetch = global.fetch;
    global.fetch = (uri, options = {}) => {
      const opts = { timeout: 15000, ...options };
      return originalFetch(uri, opts);
    };
  }

  const [expoPushToken, setExpoPushToken] = useState("");
  const [notification, setNotification] = useState(false);
  myConsole("notificationnn", notification);
  const notificationListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    if (!Notifications) {
      console.log(
        "Push notifications are unavailable in Expo Go on Android; use a development build.",
      );
      return;
    }

    console.log("App mounted - registering push notifications");

    registerForPushNotificationsAsync()
      .then(async (token) => {
        // console.log("registerForPushNotificationsAsync returned token:", token);
        if (!token) console.log("No token received");
        await storeData("deviceId", token);
        setExpoPushToken(token);
      })
      .catch((error) =>
        console.log("registerForPushNotificationsAsync ERROR:", error),
      );

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        // console.log("Notification RECEIVED:", notification);
        setNotification(notification);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        myConsole("Notification CLICK RESPONSE:", response);

        const notData = response?.notification?.request?.content?.data;
        if (queueLeadClaimReminder(notData)) {
          void Notifications.clearLastNotificationResponseAsync().catch(
            () => {},
          );
          return;
        }
        if (queueMeetingNotification(notData)) {
          void Notifications.clearLastNotificationResponseAsync().catch(
            () => {},
          );
          return;
        }

        myConsole("📦 CLICK DATA:", notData);

        if (notData?.module === "leads" && notData?.id) {
          navigate("allLead2", {
            screen: "LeadsDetails",
            params: {
              selectLeadType:
                notData.type === "calling_data" ? "calling_data" : "lead",
              item: {
                _id: notData?.id?._id || notData?.id,
              },
            },
          });
        } else if (notData?.module === "long_call_reviews") {
          navigate("allLead2", {
            screen: "CallListing",
            params: { tab: "long", status: notData?.status || "pending" },
          });
        }
      });

    // 👇 ADD THIS BLOCK
    (async () => {
      const response = await Notifications.getLastNotificationResponseAsync();

      if (response) {
        const notData = response?.notification?.request?.content?.data;
        if (queueLeadClaimReminder(notData)) {
          void Notifications.clearLastNotificationResponseAsync().catch(
            () => {},
          );
          return;
        }
        if (queueMeetingNotification(notData)) {
          void Notifications.clearLastNotificationResponseAsync().catch(
            () => {},
          );
          return;
        }

        console.log("🔥 INITIAL CLICK:", notData);

        if (notData?.module === "leads" && notData?.id) {
          setTimeout(() => {
            navigate("allLead2", {
              screen: "LeadsDetails",
              params: {
                selectLeadType:
                  notData.type === "calling_data" ? "calling_data" : "lead",
                item: {
                  _id: notData?.id?._id || notData?.id,
                },
              },
            });
          }, 500); // important delay
        } else if (notData?.module === "long_call_reviews") {
          setTimeout(() => {
            navigate("allLead2", {
              screen: "CallListing",
              params: { tab: "long", status: notData?.status || "pending" },
            });
          }, 500);
        }
      }
    })();

    return () => {
      console.log("Cleaning notification listeners");
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  LogBox.ignoreAllLogs(true);
  // console.log("insedeappp.tsxfile");
  // console.log("OTA enabled:", Updates.isEnabled);
  // console.log("OTA channel:", Updates.channel);
  // console.log("OTA runtime:", Updates.runtimeVersion);
  console.log("🔥 OTA VERSION 2");

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    const check = async () => {
      try {
        const update = await Updates.checkForUpdateAsync();
        console.log("🟢 OTA enabled:", Updates.isEnabled);
        console.log("🟢 OTA channel:", Updates.channel);
        console.log("🟢 OTA runtime:", Updates.runtimeVersion);
        console.log("🟢 OTA check result:", update);
      } catch (e) {
        console.log("🔴 OTA check error:", e);
      }
    };

    setTimeout(check, 3000);
  }, []);

  return (
    <>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <PopupRootProvider>
          <QueryClientProvider client={queryClient}>
            <Provider store={store}>
              <ToastProvider
                placement="top"
                offset={16}
                duration={2500}
                swipeEnabled
              >
                <StackNavigation />
                <GlobalPopupManager />
                <UpdateChecker />
                <AppInstructionPopup />
                <ModalPortal />
              </ToastProvider>
            </Provider>
          </QueryClientProvider>
        </PopupRootProvider>
      </GestureHandlerRootView>
    </>
  );
}
console.log("📌 Platform:", Platform.OS, "Version:", Platform.Version);

export async function schedulePushNotification({
  title = "title",
  body = "body",
  data2 = "data2",
}) {
  if (!Notifications) return;

  console.log("schedulePushNotification called", { title, body, data2 });
  try {
    const res = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { data: data2 },
      },
      trigger: { seconds: 1 },
    });
    console.log("Notification scheduled:", res);
  } catch (e) {
    console.log("schedulePushNotification ERROR:", e);
  }
}

async function registerForPushNotificationsAsync() {
  if (!Notifications) return;

  console.log("🔍 registerForPushNotificationsAsync() called");

  let token;

  if (!Device.isDevice) {
    console.log("❌ Must use a physical device for push notifications");
    return;
  }

  if (Platform.OS === "android") {
    console.log("📌 Setting Android notification channel...");
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  // Step 1: check existing permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  console.log("🔍 Existing notification status:", existingStatus);

  let finalStatus = existingStatus;

  // Step 2: request permissions
  if (existingStatus !== "granted") {
    console.log("📌 Requesting notification permissions...");
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
    console.log("📌 Requested notification status:", finalStatus);
  }

  // Step 3: if still not granted, exit
  if (finalStatus !== "granted") {
    console.log("❌ Push permission not granted!");
    return;
  }

  console.log("✅ Push permission granted!");

  try {
    console.log("📌 Fetching Expo push token...");
    const response = await Notifications.getExpoPushTokenAsync({
      projectId: "e53c2c8e-81e7-4fb9-acf7-3913c9ee6ee8",
    });

    token = response.data;
    console.log("✅ Expo Push Token:", token);
  } catch (e) {
    console.log("❌ ERROR getting token:", e);
    return;
  }

  return token;
}
