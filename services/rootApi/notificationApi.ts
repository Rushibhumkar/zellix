import { axiosInstance } from "../authApi/axiosInstance";

interface TSendNotification {
  leadId: string;
  message: string;
}

export const sendFollowUpNotification = (data: TSendNotification) =>
  axiosInstance.post("/api/lead/notification", data).then((res) => res?.data);

export const markAllNotificationsRead = async (userId: string) =>
  (await axiosInstance.post(`/api/user/notifications/read-all/${userId}`)).data;

export type CRMNotification = { _id: string; type: string; message?: string; time?: string; dataId?: string; seen?: boolean };
export type NotificationPage = { data: CRMNotification[]; unreadCount?: number; pagination: { currentPage: number; totalPage: number; isNextPage: boolean } };
