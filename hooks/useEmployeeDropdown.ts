import { useSelector } from "react-redux";
import { selectUser } from "../redux/userSlice";
import { canViewEmployeeOption, employeeOptionLabel, type AssigneeOption } from "../utils/leadAssigneeOptions";
import { useMyInfinite } from "./useMyInfinite";

type Employee = AssigneeOption & { _id: string };

export function useEmployeeDropdown({
  queryKey,
  params,
  url = "api/hrms/user",
}: {
  queryKey: string;
  params: Record<string, string | number | boolean>;
  url?: string;
}) {
  const { user } = useSelector(selectUser);
  const result = useMyInfinite({
    url,
    queryKeyName: queryKey,
    queryScope: [user?._id, user?.role],
    pramsObj: params,
  });

  const employees = (result.data || []) as Employee[];
  return {
    ...result,
    data: employees
      .filter((employee) => employee && canViewEmployeeOption(employee, user?.role))
      .map((employee) => ({ ...employee, optionLabel: employeeOptionLabel(employee) })),
  };
}
