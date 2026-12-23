import { fetchPreparedLeads } from "../../utils/todayTasksPreparation";
import { readLeadData, retryLeadRead } from "../../utils/leadReadRetry";
import { isCancel } from "axios";
import type { LeadRequestTiming } from "../../utils/leadSavePerformance";
import { axiosInstance } from "../authApi/axiosInstance";
import { myConsole } from "../../hooks/useConsole";
import { popUpConfToast } from "../../utils/toastModalByFunction";
import { popupModal2 } from "../../utils/toastFunction";
import { queryKeyCRM } from "../../utils/queryKeys";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { selectUser } from "../../redux/userSlice";
let a = {
  // clientEmail: "danish@gmail.com",
  // clientMobile: "91-1234567890",
  // clientName: "danish",
  // name: "javed",
  type: "calling_data",
  // whatsapp: "https://wa.me/1234567890",
  srManager: "654cd54188f83cd465c9e39d",
};

export const collectionApi = (type: string = "lead") =>
  type === "calling_data" ? "/api/calling-data" : "/api/lead";

export const addLead = (data, toast) => {
  return (
    axiosInstance
      .post(
        collectionApi(
          Array.isArray(data?.data) ? data.data[0]?.type : data?.data?.type,
        ),
        data,
      )
      // .then((res) => res?.data)
      .then((res) => {
        // popUpConfToast.successMessage(res?.data)
        return res?.data;
      })
      .catch((err) => {
        myConsole("errUpdateCasessss", err?.response?.data);
        throw err?.response?.data || new Error("Request failed");
        // popUpConfToast.errorMessage('Server error')
      })
  );
};

export const createLeadFromCalling = (data) => {
  return axiosInstance
    .post(`${collectionApi(data?.type)}/create/v2`, data)
    .then((res) => res?.data)
    .catch((err) => {
      myConsole("createLeadFromCallingErr", err?.response?.data);

      throw err?.response?.data || new Error("Request failed");
    });
};

export const updateLead = ({ id, data }, toast) => {
  return (
    axiosInstance
      .put(`${collectionApi(data?.data?.type)}/leadUpdateById/${id}`, data)
      // .then((res) => res?.data)
      .then((res) => {
        // popUpConfToast.successMessage(res?.data)
        return res?.data;
      })
      .catch((err) => {
        myConsole("errUpdateCaseerre", err?.response?.data);
        throw err?.response?.data || new Error("Request failed");
      })
  );
};

export const deleteLead = (data: string[], type: string = "lead") => {
  return (
    axiosInstance
      .post(`${collectionApi(type)}/deleteLeadsByIds`, data)
      // .then((res) => res)
      .then((res) => {
        // popUpConfToast.successMessage(res?.data);
        return res?.data;
      })
      .catch((err) => {
        myConsole("errUpdateCase", err?.response?.data);
        // popUpConfToast.errorMessage("Server error");
      })
  );
};

export const leadStatusUpdate = ({
  id,
  data,
  timing,
  type,
}: {
  id: string;
  data: any;
  timing?: LeadRequestTiming;
  type?: string;
}) => {
  return (
    axiosInstance
      .post(`${collectionApi(type)}/statusUpdateById/${id}`, data, {
        leadSaveTiming: timing,
      })
      // .then((res) => res)
      .then((res) => {
        // popUpConfToast.successMessage(res?.data)
        return res?.data;
      })
      .catch((err) => {
        throw err;
        // myConsole('errUpdateCase', err?.response?.data)
        // popUpConfToast.errorMessage('Server error')
      })
  );
};

export const leadAssignById = (data: any, type = "lead") =>
  axiosInstance.put(`${collectionApi(type)}/leadAssignById`, data);

export const getHrLeadAssignOptions = (type: string) =>
  axiosInstance
    .get(`${collectionApi(type)}/hr-assign-options`)
    .then((res) => res.data?.data ?? []);

export const leadCallTrack = ({ id, data }: any) => {
  return axiosInstance.post(`/api/lead/updateCallLogById/${id}`, data);
};

export const getLeadDetailById = (
  id: string,
  summary = false,
  type = "lead",
) => {
  return axiosInstance
    .get(`${collectionApi(type)}/getLeadById/${id}`, {
      params: summary ? { view: "summary" } : undefined,
    })
    .then((res) => res?.data);
};

type HrLeadListingFilterOptions = {
  members: Record<string, { value: string; label: string }[]>;
  teams: { _id: string; name: string }[];
  projects: { _id: string; projectName: string }[];
};

export const getHrLeadListingFilterOptions = (signal?: AbortSignal) =>
  axiosInstance
    .get<HrLeadListingFilterOptions>("/api/lead/listing-filter-options", {
      signal,
    })
    .then(({ data }) => data);

export const searchLeadOptions = async ({
  search = "",
  pageParam = 1,
  limit = 20,
  individual,
  pickerDefault,
  signal,
}: {
  search?: string;
  pageParam?: number;
  limit?: number;
  individual?: boolean;
  pickerDefault?: boolean;
  signal?: AbortSignal;
}) => {
  const response = await axiosInstance.get("/api/lead/search-options", {
    params: {
      search,
      page: pageParam,
      limit,
      ...(individual && { individual: true }),
      ...(pickerDefault && { pickerDefault: true }),
    },
    signal,
  });
  return response.data;
};

export const getLeadFolders = (type = "lead", signal?: AbortSignal) =>
  readLeadData(
    "folders",
    () =>
      axiosInstance.get(`${collectionApi(type)}/folders`, {
        params: { type },
        signal,
      }),
    signal,
  ).then((res) => res?.data?.data || []);

export const createLeadFolder = (data: {
  name: string;
  color: string;
  type?: string;
}) =>
  axiosInstance
    .post(`${collectionApi(data?.type)}/folders`, data)
    .then((res) => res?.data);

export const updateLeadFolder = (
  folderId: string,
  data: { name?: string; color?: string },
  type: string = "lead",
) =>
  axiosInstance
    .patch(`${collectionApi(type)}/folders/${folderId}`, data)
    .then((res) => res?.data);

export const deleteLeadFolder = (folderId: string, type: string = "lead") =>
  axiosInstance
    .delete(`${collectionApi(type)}/folders/${folderId}`)
    .then((res) => res?.data);

export const addLeadsToFolder = (
  folderId: string,
  leadIds: string[],
  type: string = "lead",
) =>
  axiosInstance
    .post(`${collectionApi(type)}/folders/${folderId}/leads`, { leadIds })
    .then((res) => res?.data);

export const removeLeadsFromFolder = (
  folderId: string,
  leadIds: string[],
  type: string = "lead",
) =>
  axiosInstance
    .delete(`${collectionApi(type)}/folders/${folderId}/leads`, {
      data: { leadIds },
    })
    .then((res) => res?.data);

export const getLead = async ({
  search = null,
  pageParam = 1,
  type = "lead",
  limit = 20,
  status,
  individual,
  pagination = true,
  srManager,
  manager,
  assistantManager,
  teamLead,
  agent,
  startDate,
  endDate,
  skipType,
  dateKey,
  source,
  projectId,
  teamId,
  folderId,
  signal = undefined as AbortSignal | undefined,
}) => {
  try {
    const request = {
      params: {
        page: pageParam,
        search,
        type,
        ...(limit && { limit }),
        ...(status && { status }),
        ...(individual && { individual }),
        ...(pagination && { pagination }),
        ...(srManager && { srManager }),
        ...(manager && { manager }),
        ...(assistantManager && { assistantManager }),
        ...(teamLead && { teamLead }),
        ...(agent && { agent }),
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        ...(skipType && { skipType }),
        ...(dateKey && { dateKey }),
        ...(source && { source }),
        ...(projectId && { projectId }),
        ...(teamId && { teamId }),
        ...(folderId && { folderId }),
      },
      signal,
    };
    if (folderId === "todays-tasks")
      return await fetchPreparedLeads(request.params, signal);
    const response = await readLeadData(
      "leads",
      () => axiosInstance.get(collectionApi(type), request),
      signal,
    );
    return response.data;
  } catch (err) {
    if (
      !signal?.aborted &&
      !isCancel(err) &&
      (err as any)?.name !== "AbortError"
    ) {
      console.log("getLeadErrPag", err);
    }
    throw err;
  }
};

export const getLeadPool = async ({
  pageParam = 1,
  search = "",
  type = "lead",
  limit = 10,
  pagination = true,
}) => {
  try {
    const response = await axiosInstance.get("api/lead/leadPoolList", {
      params: {
        page: pageParam,
        search,
        type,
        limit: limit,
        pagination: pagination,
      },
    });
    return response.data;
  } catch (err) {
    console.log("getLeadPoolErr", err);
  }
};

export const assigningUser = ({ srManager = null, search = null }) => {
  return axiosInstance
    .get("api/user/assigningUsers", {
      params: {
        srManager,
        search,
      },
    })
    .then((res) => {
      return res?.data;
    })
    .catch((err) => {
      myConsole("assigningUserErr", err?.response?.data);
      throw new Error(err);
    });
};

export const addLeadNote = ({ id, note, type }: { id: string; note: string; type?: string }) =>
  axiosInstance.post(`${collectionApi(type)}/addNotes/${id}`, { note });

export const updateLeadNote = ({ id, noteId, note, type }: {
  id: string; noteId: string; note: string; type?: string;
}) => axiosInstance.put(`${collectionApi(type)}/notes/${id}/${noteId}`, { note });

export const deleteLeadNote = ({ id, noteId, type }: {
  id: string; noteId: string; type?: string;
}) => axiosInstance.delete(`${collectionApi(type)}/notes/${id}/${noteId}`);

export const leadWriteErrorMessage = (error: any, fallback: string) => {
  const response = error?.response?.data;
  const message = typeof response === "string" ? response : response?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
};

export const canClaimAssignedLead = (lead: any, user: any) =>
  Boolean(lead?._id && user?._id && lead.type !== "calling_data" && (
    user.role === "sup_admin" || user.role === "sub_admin" ||
    String(lead.assign?._id ?? lead.assign ?? "") === String(user._id)
  ));

export const getUserInfoLeadDeatil = async (id: string) => {
  try {
    const res = await axiosInstance.get(`/api/lead/getAssignedHistory/${id}`);
    return res?.data?.data || [];
  } catch (err) {
    myConsole("userInfoErr", err);
  }
};

export const getLogsInfoLeadDeatil = async (id: string) => {
  try {
    const res = await axiosInstance.get(`/api/lead/getStatusHistory/${id}`);
    return res?.data?.data || [];
  } catch (err) {
    myConsole("userInfoErr", err);
  }
};

export const claimLead = (id: string) =>
  axiosInstance.post(`/api/lead/claimLead/${id}`).then(({ data }) => data);
export const deleteLeadsByIds = async (ids: string[]) => {
  try {
    popupModal2.wantLoading();
    const res = await axiosInstance.post(`/api/lead/deleteLeadsByIds`, ids);
    popUpConfToast.successMessage(res?.data?.message || "Deleted Successfully");
    return res?.data?.data || [];
  } catch (err) {
    popUpConfToast.errorMessage(err?.response?.data || "Something went wrong");
    // myConsole('claimLeadErr', err?.response?.data)
    myConsole("err", err);
  }
};
// claimLead

const fetchLatestMeetings = async (id: string) => {
  const { data } = await axiosInstance.get(`/api/meeting/getLatestMeetings/${id}`);
  const meetings = data?.data ?? [];
  return { meetings, totalMeetings: data?.totalMeetings ?? meetings.length };
};

export const useLatestMeetings = (id: string) => {
  const { user } = useSelector(selectUser);
  return useQuery({
    queryKey: [queryKeyCRM.getMeeting, "latestMeetings", id, user?._id],
    staleTime: 60_000,
    queryFn: () => fetchLatestMeetings(id),
    enabled: Boolean(id && user?._id),
    retry: retryLeadRead,
  });
};
