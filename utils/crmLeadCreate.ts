import { checkPermission } from "./commonFunctions";
import { isFullCrmAdmin, UserRole } from "./roles";
import { canViewEmployeeOption, employeeOptionLabel, employeeOptionStatus, type AssigneeOption } from "./leadAssigneeOptions";

const TEAM_LEAD_ROLES = new Set<string>([
  UserRole.sr_manager,
  UserRole.manager,
  UserRole.assistant_manager,
  UserRole.team_lead,
]);

export const isCrmCreateAdmin = isFullCrmAdmin;

export const crmCollectionType = (type?: string) =>
  type === "calling_data" ? "calling_data" : "lead";

export function hasCrmCreatePermission(
  permission: Record<string, any>,
  type: string | undefined,
  action: "add" | "assign" | "sidebar",
  role?: string,
) {
  const module = type === "calling_data" ? "CallingData" : "Leads";
  return (
    checkPermission(permission, module, action, role) ||
    (module === "CallingData" &&
      permission.CallingData?.[action] === undefined &&
      checkPermission(permission, "Leads", action, role))
  );
}

export function canDelegateCrmCreate(
  permission: Record<string, any>,
  type: string,
  role?: string,
) {
  if (!role || !hasCrmCreatePermission(permission, type, "add", role))
    return false;
  return (
    role === UserRole.hr ||
    (TEAM_LEAD_ROLES.has(role) &&
      hasCrmCreatePermission(permission, type, "assign", role))
  );
}

interface CrmCreateUser extends AssigneeOption {
  _id?: string;
  id?: string;
  value?: string;
}

export function crmCreateAssignees(users: CrmCreateUser[] = [], role?: string) {
  const active: { value: string; label: string }[] = [];
  const former: typeof active = [];
  for (const user of users) {
    if (!user || !canViewEmployeeOption(user, role)) continue;
    const value = user._id || user.id || user.value;
    const label = employeeOptionLabel(user);
    if (!value || !label) continue;
    (employeeOptionStatus(user) ? former : active).push({ value, label });
  }
  return [...active, ...former];
}
