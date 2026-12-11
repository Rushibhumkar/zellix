import type { NotificationPage } from "../rootApi/notificationApi";
import { axiosInstance } from "../authApi/axiosInstance"

export const getNotificationHrm = ({ pageParam = 1 }) => {
    return axiosInstance.get(`/api/hrms/user/getNotifications`, {
        params: {
            page: pageParam,
            per_page: 15
        }
    })
        .then(res => res?.data)
        .catch((err) => console.log('errorGetAttendanceChart', err))
}

export const getNotificationInCRM = async ({ pageParam = 1, id, signal }: { pageParam?: number; id: string; signal?: AbortSignal }) => {
    const response = await axiosInstance.get<NotificationPage>(`/api/user/getNotificationsById/${id}`, { params: { page: pageParam }, signal });
    if (!Array.isArray(response.data?.data)) throw new Error("Invalid notifications response.");
    return response.data;
};
