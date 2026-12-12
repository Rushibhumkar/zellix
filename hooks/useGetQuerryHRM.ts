import { useSelector } from "react-redux";
import { selectUser } from "../redux/userSlice";
import { canViewEmployeeOption, employeeOptionLabel, type AssigneeOption } from "../utils/leadAssigneeOptions";
import { isFullCrmAdmin } from "../utils/roles";
import type { NotificationPage } from "../services/rootApi/notificationApi";
import { getAttendanceList } from "../services/hrmApi/attendanceListApi";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  getAllCandidates,
  getAllUserHRM,
  getAvailableRoles,
  getCandidateDetails,
  getSrManagers,
  getTeamsBySrManager,
  userDetailHRM,
} from "../services/hrmApi/userHrmApi";
import {
  getAllLeave,
  getLeaveDashboardData,
  getLeaveDetail,
  getTodayLeave,
} from "../services/hrmApi/leaveHrmApi";
import {
  getDeveloperForCheckInOut,
  getMeetingForCheckInOut,
} from "../services/hrmApi/checkinOutApi";
import {
  getAllAttendance,
  getAttendanceDetail,
  getDashboardAttendance,
  getIssueAttendance,
  getTodayAbsent,
} from "../services/hrmApi/attendanceApi";
import {
  getAgentLeaveCount,
  getAttendanceChart,
  getLeaveChart,
  getUserStatusChart,
} from "../services/hrmApi/graphApi";
import {
  getNotificationHrm,
  getNotificationInCRM,
} from "../services/hrmApi/extraApi";

//1.users
export const useGetAllUserHRM = ({ search, userStatus = "", status = "" }) => {
  // return useQuery({
  //     queryKey: ['getAllUserHRM'],
  //     queryFn: () => getAllUserHRM({ page, search }),
  //     staleTime: Infinity,
  // })
  let res = useInfiniteQuery<any, any>({
    queryKey: ["getAllUserHRM", search, userStatus, status],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => getAllUserHRM({ search, pageParam, userStatus, status }),
    getNextPageParam: (lastPage, allPages) => {
      return lastPage?.pagination?.hasNext
        ? lastPage?.pagination?.next
        : undefined;
    },
  });
  let data: any = [];
  if (res) {
    data = res?.data?.pages?.map((page) => page?.data).flat();
  }
  const rawTotal = res.data?.pages?.[0]?.pagination?.totalItem;
  const totalCount =
    rawTotal !== null && rawTotal !== undefined && rawTotal !== "" &&
    Number.isFinite(Number(rawTotal)) && Number(rawTotal) >= 0
      ? Number(rawTotal)
      : undefined;
  return { ...res, data, totalCount };
};

export const useUserDetailHRM = ({ id }) => {
  return useQuery({
    queryKey: ["userDetailHRM", id],
    queryFn: () => userDetailHRM({ id }),
    staleTime: Infinity,
    enabled: !!id,
  });
};

export const useGetSrManagers = () => {
  const { user } = useSelector(selectUser);
  return useQuery({
    queryKey: ["getSrManagers", user?._id, user?.role],
    queryFn: () => getSrManagers(),
    enabled: Boolean(user?._id),
    select: (result: { data: (AssigneeOption & { _id: string })[] }) => ({
      ...result,
      data: (result.data || [])
        .filter((person) => canViewEmployeeOption(person, user?.role))
        .map((person) => ({
          ...person,
          optionLabel: employeeOptionLabel(person),
          disabledReason: isFullCrmAdmin(user?.role) ? undefined : person.disabledReason,
        })),
    }),
  });
};

export const useGetTeamsBySrManager = ({ id }) => {
  return useQuery({
    queryKey: ["getTeamsBySrManager", id],
    queryFn: async () => {
      const fetchedData = await getTeamsBySrManager({ id });
      const modifiedData = fetchedData.map((item) => ({
        ...item,
        name: item?.label,
        _id: item.value,
      }));
      return modifiedData;
    },
    staleTime: Infinity,
    enabled: !!id,
  });
};

export const useGetAvailableRoles = ({ id }) => {
  return useQuery({
    queryKey: ["getAvailableRoles", id],
    // queryFn: () => getAvailableRoles({ id }),
    queryFn: async () => {
      const fetchedData = await getAvailableRoles({ id });
      const modifiedData = fetchedData.map((item) => ({
        ...item,
        name: item?.label,
        _id: item.value,
      }));
      return modifiedData;
    },
    staleTime: Infinity,
    enabled: !!id ? true : false,
  });
};

//2.Leave
export const useGetAllLeave = ({ search, startDate, endDate, payType = "", status = "", today = "" }) => {
  let res = useInfiniteQuery<any, any>({
    queryKey: ["getAllLeave", search, startDate, endDate, payType, status, today],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getAllLeave({ search, pageParam, startDate, endDate, payType, status, today }),
    getNextPageParam: (lastPage, allPages) => {
      return lastPage?.pagination?.isNextPage
        ? parseInt(lastPage.pagination.currentPage) + 1
        : null;
    },
  });
  let data: any = [];
  if (res) {
    data = res?.data?.pages?.map((page) => page?.data).flat();
  }
  const rawTotal = res.data?.pages?.[0]?.pagination?.totalItem;
  const totalCount =
    rawTotal !== null && rawTotal !== undefined && rawTotal !== "" &&
    Number.isFinite(Number(rawTotal)) && Number(rawTotal) >= 0
      ? Number(rawTotal)
      : undefined;
  return { ...res, data, totalCount };
};

export const useGetLeaveDetail = ({ id }) => {
  return useQuery({
    queryKey: ["getLeaveDetail", id],
    queryFn: () => getLeaveDetail({ id }),
    staleTime: Infinity,
    enabled: !!id,
  });
};

//3.dashBoard
export const useGetTodayLeaveEmp = () => {
  return useQuery({
    queryKey: ["TodayLeaveEmp"],
    queryFn: getTodayLeave,
    staleTime: Infinity,
  });
};

//checkIn checkOut
export const useGetDeveloperForCheckInOut = () => {
  return useQuery({
    queryKey: ["getDeveloperForCheckInOut"],
    // queryFn: getDeveloperForCheckInOut,
    queryFn: async () => {
      const fetchedData = await getDeveloperForCheckInOut();
      const modifiedData = fetchedData?.options?.map((item) => ({
        ...item,
        name: item?.label,
        _id: item.value,
      }));
      return modifiedData;
    },
    staleTime: Infinity,
  });
};

export const useGetMeetingForCheckInOut = () => {
  return useQuery({
    queryKey: ["getMeetingForCheckInOut"],
    // queryFn: getMeetingForCheckInOut,
    queryFn: async () => {
      const fetchedData = await getMeetingForCheckInOut();
      const modifiedData = fetchedData?.options?.map((item) => ({
        ...item,
        name: item?.label,
        _id: item.value,
      }));
      return modifiedData;
    },
    staleTime: Infinity,
  });
};

//4.Attendance
export const useGetAllAttendance = ({ search, startDate, endDate, userId = "" }) => {
  let res = useInfiniteQuery<any, any>({
    queryKey: ["getAllAttendance", userId, search, startDate, endDate],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getAllAttendance({ search, pageParam, startDate, endDate, userId }),
    getNextPageParam: (lastPage, allPages) => {
      // console.log('lastPage?.pagination', lastPage?.pagination)
      return lastPage?.pagination?.isNextPage
        ? parseInt(lastPage.pagination.currentPage) + 1
        : null;
    },
  });
  let data: any = [];
  if (res) {
    data = res?.data?.pages?.map((page) => page?.data).flat();
  }
  const rawTotal = res.data?.pages?.[0]?.pagination?.totalItem;
  const totalCount =
    rawTotal !== null && rawTotal !== undefined && rawTotal !== "" &&
    Number.isFinite(Number(rawTotal)) && Number(rawTotal) >= 0
      ? Number(rawTotal)
      : undefined;
  return { ...res, data, totalCount };
};

export const useGetSingleUserAttList = ({
  search,
  startDate,
  endDate,
  userId,
  status = "",
  accountId = "",
}: { search: string; startDate: string; endDate: string; userId: string; status?: string; accountId?: string }) => {
  let res = useInfiniteQuery<any, any>({
    queryKey: ["getSingleUserAttList", userId, search, startDate, endDate, status, accountId],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getAttendanceList({ tab: "all", search, pageParam: Number(pageParam), startDate, endDate, userId, status, signal }),
    getNextPageParam: (lastPage, allPages) => {
      return lastPage?.pagination?.isNextPage
        ? parseInt(lastPage.pagination.currentPage) + 1
        : null;
    },
    enabled: !!userId && !!accountId,
    retry: (count, error: any) => ![401, 403].includes(error?.response?.status) && count < 1,
  });
  let data: any = [];
  if (res) {
    data = res?.data?.pages?.map((page) => page?.data).flat();
  }
  const rawTotal = res.data?.pages?.[0]?.pagination?.totalItem;
  const totalCount =
    rawTotal !== null && rawTotal !== undefined && rawTotal !== "" &&
    Number.isFinite(Number(rawTotal)) && Number(rawTotal) >= 0
      ? Number(rawTotal)
      : undefined;
  return { ...res, data, totalCount };
};
//issue

export const useGetIssueAttendance = ({ userId = "" } = {}) => {
  // return useQuery({
  //     queryKey: ['getIssueAttendance'],
  //     queryFn: getDashboardAttendance,
  //     staleTime: Infinity,
  // })
  let res = useInfiniteQuery<any, any>({
    queryKey: ["getIssueAttendance", userId],
    queryFn: ({ pageParam }) => getIssueAttendance({ pageParam, userId }),
    getNextPageParam: (lastPage, allPages) => {
      return lastPage?.pagination?.isNextPage
        ? parseInt(lastPage.pagination.currentPage) + 1
        : null;
    },
  });
  let data: any = [];
  if (res) {
    data = res?.data?.pages?.map((page) => page?.data).flat();
  }
  return { ...res, data };
};

export const useGetAttendanceDetail = ({ id }) => {
  return useQuery({
    queryKey: ["getAttendanceDetail", id],
    queryFn: () => getAttendanceDetail({ id }),
    staleTime: Infinity,
    enabled: !!id,
  });
};

export const useGetTodayAbsent = () => {
  return useQuery({
    queryKey: ["getTodayAbsent"],
    queryFn: getTodayAbsent,
    staleTime: Infinity,
  });
};

//5. graph chart
export const useGetAttendanceChart = ({ isEnable = false }) => {
  return useQuery({
    queryKey: ["getAttendanceChart"],
    queryFn: getAttendanceChart,
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnMount: "always",
    enabled: !!isEnable,
  });
};
export const useGetAgentLeaveCount = ({ isEnable = false }) => {
  return useQuery({
    queryKey: ["getAgentLeaveCount"],
    queryFn: getAgentLeaveCount,
    staleTime: Infinity,
    enabled: !!isEnable,
  });
};
export const useGetLeaveChart = ({ isEnable }) => {
  return useQuery({
    queryKey: ["getLeaveChart"],
    queryFn: getLeaveChart,
    staleTime: Infinity,
    enabled: !!isEnable,
  });
};
export const useGetUserStatusChart = ({ isEnable }) => {
  return useQuery({
    queryKey: ["getUserStatusChart"],
    queryFn: getUserStatusChart,
    staleTime: 60_000,
    refetchOnMount: "always",
    enabled: isEnable,
  });
};

//setting, notification screen
export const useGetNotificationHrm = () => {
  let res = useInfiniteQuery<any, any>({
    queryKey: ["getNotificationHrm"],
    queryFn: ({ pageParam }) => getNotificationHrm({ pageParam }),
    getNextPageParam: (lastPage, allPages) => {
      return lastPage?.pagination?.isNextPage
        ? parseInt(lastPage.pagination.currentPage) + 1
        : null;
    },
  });
  let data: any = [];
  if (res) {
    data = res?.data?.pages?.map((page) => page?.data).flat();
  }
  return { ...res, data };
};
//
export const useGetNotificationInCRM = ({ id }: { id?: string }) => {
  const res = useInfiniteQuery<NotificationPage, Error>({
    queryKey: ["getNotificationInCRM", id],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => getNotificationInCRM({ pageParam: Number(pageParam), id: id!, signal }),
    getNextPageParam: lastPage => lastPage?.pagination?.isNextPage ? Number(lastPage.pagination.currentPage) + 1 : undefined,
    enabled: !!id,
    staleTime: 15000,
  });
  const pages = res.data?.pages || [];
  return { ...res, data: pages.flatMap(page => Array.isArray(page?.data) ? page.data : []), unreadCount: pages[0]?.unreadCount };
};

export const useGetAllCandidates = ({ search, limit = 10, status = "", startDate = "", endDate = "" }) => {
  const res = useInfiniteQuery<any, any>({
    queryKey: ["getAllCandidates", search, limit, status, startDate, endDate],
    queryFn: ({ pageParam = 1 }) =>
      getAllCandidates({ pageParam, limit, search, status, startDate, endDate }),
    getNextPageParam: (lastPage) => {
      return lastPage?.pagination?.isNextPage
        ? parseInt(lastPage?.pagination?.currentPage) + 1
        : null;
    },
  });

  let data: any = [];
  if (res) {
    data = res?.data?.pages?.map((page) => page?.data).flat();
  }

  return { ...res, data };
};

export const useGetCandidateDetails = ({ id }) => {
  return useQuery({
    queryKey: ["getCandidateDetails", id],
    queryFn: () => getCandidateDetails({ id }),
    enabled: !!id,
    staleTime: Infinity,
  });
};
