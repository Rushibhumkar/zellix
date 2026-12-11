import type { CRMNotification } from "../services/rootApi/notificationApi";

// These root entries keep the existing notification screen and tab history underneath.
export function notificationTarget(item: Pick<CRMNotification, "type" | "dataId">) {
  const id = typeof item.dataId === "string" && /^[a-f0-9]{24}$/i.test(item.dataId) ? item.dataId : undefined;
  const params = { from: "notifications", ...(id ? { item: { _id: id, dataId: id, from: "nav" } } : {}) };
  switch (item.type?.toLowerCase()) {
    case "lead": return { route: "NotificationLeads", screen: id ? "LeadsDetails" : "allLead", params, module: "Leads", detail: !!id };
    case "meeting": return { route: "NotificationMeetings", screen: id ? "MeetingDetails" : "AllMeetings", params, module: "Meeting", detail: !!id };
    case "booking": return { route: "NotificationBookings", screen: id ? "BookingDetail" : "allBookings", params, module: "Bookings", detail: !!id };
    case "longcallreview": return { route: "NotificationLeads", screen: "CallListing", params: { from: "notifications", tab: "long", status: item.dataId || "pending" }, module: "LongCallReview", detail: false };
    case "leave": return { route: "NotificationLeave", screen: id ? "LeaveDetail" : "AllLeave", params, module: "Leaves", detail: !!id };
    case "attendance": return { route: "NotificationAttendance", screen: id ? "AttendanceDetail" : "AllAttendance", params, module: "Attendance", detail: !!id };
    case "user": return { route: "NotificationUsers", screen: id ? "UserDetailHRM" : "AllUSersHRM", params, module: "Users", detail: !!id };
    default: return null;
  }
}

export function openNotificationTarget(navigation: any, target: NonNullable<ReturnType<typeof notificationTarget>>) {
  // Default nested initialization makes the target the first route: Back bubbles to notifications.
  navigation.push(target.route, { screen: target.screen, params: target.params });
}
