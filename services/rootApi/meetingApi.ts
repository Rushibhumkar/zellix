import { myConsole } from "../../hooks/useConsole";
import { axiosInstance } from "../authApi/axiosInstance"
export type MeetingMutationContext = { expectedEntryId: string; expectedVersion: number };

interface TAddMeeting {
    requestId: string;
    members: string[];
    agents: string[];
    clientAddress?: string;
    clientCity?: string;
    clientCountry: string;
    lead: string;
    meetingMode: 'physical' | 'virtual';
    location?: string;
    virtualMeetingLink?: string;
    productPitch?: string;
    remarks?: string;
    scheduleDate: string;
    self: boolean;
    status: 'conducted' | 'schedule';
}

interface TAddMeetingEntry {
    requestId: string;
    expectedEntryId: string;
    expectedVersion: number;
    sourceEntryId: string;
    clientAddress?: string;
    clientCity?: string;
    clientCountry?: string;
    status?: "schedule" | "conducted";
    scheduleDate: string;
    productPitch?: string;
    meetingMode: 'physical' | 'virtual';
    location?: string;
    virtualMeetingLink?: string;
    remarks?: string;
    coordinates?: { lat?: number | null; lng?: number | null };
    self: boolean;
    members: string[];
}

export const addMeeting = (data: TAddMeeting) => {
    return axiosInstance.post('/api/meeting', data)
        .then((res) => res)
}

export const addMeetingEntry = (meetingId: string, data: TAddMeetingEntry) => {
    return axiosInstance.post(`/api/meeting/${meetingId}/entries`, data)
}

export const cancelMeetingEntry = (meetingId: string, entryId: string, reason: string, context: { expectedEntryId: string; expectedVersion: number }) =>
    axiosInstance.post(`/api/meeting/${meetingId}/entries/${entryId}/cancel`, { ...context, reason });

export const updateMeeting = ({ id, data }: { id: string; data: MeetingMutationContext & Record<string, any> }) => {
    return axiosInstance.put(`/api/meeting/updateMeetingById/${id}`, data)
        .then((res) => res)
}

export const deleteMeeting = (id: [string]) => {
    return axiosInstance.post('/api/meeting/deleteMeetingsById', id)
        .then((res) => res)
        .catch(err => {
            throw new Error(err)
        })
}

export const meetingRescheduled = (id: string, data: MeetingMutationContext & { requestId: string } & Record<string, any>) => {
    return axiosInstance.post(`/api/meeting/reScheduleMeetingById/${id}`, data)

}
export const meetingOtpGenerate = (id: string) => {
    return axiosInstance.post(`/api/meeting/meetingOtpGenerate/${id}`)
        .then(res => res)
        .catch(err => {
            throw new Error(err)
        })
}
export const meetingOtpVerify = (id: string, data) => {
    return axiosInstance.post(`/api/meeting/meetingOtpVerify/${id}`, data)
        .then(res => res)
        .catch(err => {
            throw new Error(err)
        })
}

export const meetingConduct = (id: string, data: MeetingMutationContext & { remarks: string } & Record<string, any>) => {
    return axiosInstance.post(`/api/meeting/conductById/${id}`, data)
        .then(res => res)
}

export interface MeetingListParams {
    search?: string | null;
    pageParam?: number;
    limit?: number;
    status?: string | string[];
    pagination?: boolean;
    srManager?: string | string[];
    manager?: string | string[];
    assistantManager?: string | string[];
    teamLead?: string | string[];
    agent?: string | string[];
    startDate?: string;
    endDate?: string;
    sort?: "scheduleDate";
}

export const getMeeting = async ({
    search = null,
    pageParam = 1,
    limit,
    status,
    pagination = true,
    srManager,
    manager,
    assistantManager,
    teamLead,
    agent,
    startDate,
    endDate,
    sort,
}: MeetingListParams) => {
    try {
        const response = await axiosInstance.get('api/meeting', {
            paramsSerializer: { indexes: null },
            params: {
                page: pageParam,
                search,
                ...(limit && { limit }),
                ...(status && { status }),
                ...(srManager && { srManager }),
                ...(manager && { manager }),
                ...(assistantManager && { assistantManager }),
                ...(teamLead && { teamLead }),
                ...(agent && { agent }),
                ...(startDate && { startDate }),
                ...(endDate && { endDate }),
                ...(sort && { sort }),
                ...(pagination && { pagination }),
            },
        });
        return response.data
    }
    catch (err) {
        console.log('getMeetingErrPag', err)
        throw err;
    }
}

export const getMeetingById = async (id) => {
    try {
        const response = await axiosInstance.get(`api/meeting/meetingDetailsById/${id}`)
        return response.data
    }
    catch (err) {
        console.log('getMeetingByIdErrPag', err)
        throw err;
    }
}

export const getMeetingForBooking = async ({
    search = '',
    pageParam = 1,
}) => {
    try {
        const response = await axiosInstance.get(`api/booking/source-options`, {
            params: {
                page: pageParam,
                search
            },
        })
        return response.data
    }
    catch (err) {
        console.log('getMeetingForBookingErrPag', err)
    }
}
