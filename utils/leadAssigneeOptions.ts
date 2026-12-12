import { isFullCrmAdmin } from "./roles";

export type AssigneeOption = {
  optionStatus?: string;
  accountStatus?: string;
  activeStatus?: string;
  inactiveReason?: string;
  optionLabel?: string;
  label?: string;
  name?: string;
  lastName?: string;
  disabledReason?: string;
};

export function employeeOptionStatus(user?: AssigneeOption) {
  if (!user) return null;
  if (user.optionStatus === "Inactive" || user.optionStatus === "Resigned" || user.optionStatus === "Terminated")
    return user.optionStatus;
  if (user.activeStatus === "resign" || user.inactiveReason === "resigned") return "Resigned";
  if (user.activeStatus === "terminated" || user.inactiveReason === "terminated") return "Terminated";
  return user.accountStatus === "inactive" ? "Inactive" : null;
}

export const canViewEmployeeOption = (user: AssigneeOption, role?: string) =>
  isFullCrmAdmin(role) || !employeeOptionStatus(user);

export function employeeOptionLabel(user: AssigneeOption, fallback = "") {
  const name = user.label?.trim() || [user.name, user.lastName].filter(Boolean).join(" ") || fallback;
  const status = employeeOptionStatus(user);
  return user.optionLabel || (status ? `${name || "Unnamed user"} · ${status}` : name);
}
