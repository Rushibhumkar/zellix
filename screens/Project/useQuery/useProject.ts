import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  getProjectById,
  getProjectList,
} from "../../../services/rootApi/projectApi";
import { useEmployeeDropdown } from "../../../hooks/useEmployeeDropdown";

export const useGetProjectList = ({ search }: any) => {
  const res = useInfiniteQuery({
    queryKey: ["getProjectList", search],

    queryFn: ({ pageParam = 1 }) =>
      getProjectList({
        pageParam,
        search,
        limit: 20,
        pagination: true,
      }),

    getNextPageParam: (lastPage) => {
      const current = Number(lastPage?.pagination?.currentPage || 1);
      return lastPage?.pagination?.hasNext ? current + 1 : undefined;
    },

    initialPageParam: 1,
  });

  // ✅ FIX: since API now returns { data: [], pagination: {} }
  const data = res?.data?.pages?.flatMap((page) => page?.data || []) || [];

  // ✅ ADD: total count
  const totalCount = res?.data?.pages?.[0]?.pagination?.totalItem || 0;

  return { ...res, data, totalCount };
};

export const useGetProjectById = (id) => {
  let res = useQuery({
    queryKey: ["getProjectById", id],
    queryFn: async () => await getProjectById(id),
    staleTime: Infinity,
    enabled: !!id,
  });
  return res?.data || {};
};

export const useGetApproveUser = ({ search = "" }) => useEmployeeDropdown({
  queryKey: "useGetApproveUser",
  params: { search, status: "approved", dropdown: true },
});
