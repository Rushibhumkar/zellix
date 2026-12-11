type Reminder = { recipientId: string; reminderId: string };
let pending: Reminder | null = null;
const consumed = new Set<string>();
const listeners = new Set<() => void>();
export const pendingLeadClaimReminder = () => pending;
export function queueLeadClaimReminder(data: any): boolean {
  if (data?.type !== "LeadClaimReminder" || !/^[a-f0-9]{24}$/i.test(data?.recipientId || "") ||
      typeof data?.reminderId !== "string" || !data.reminderId) return false;
  if (consumed.has(data.reminderId) || pending?.reminderId === data.reminderId) return true;
  pending = { recipientId: data.recipientId, reminderId: data.reminderId };
  listeners.forEach(listener => listener());
  return true;
}
export function subscribeLeadClaimReminder(listener: () => void) {
  listeners.add(listener); listener();
  return () => { listeners.delete(listener); };
}
export function consumeLeadClaimReminder(reminderId: string) {
  consumed.add(reminderId);
  if (consumed.size > 100) consumed.delete(consumed.values().next().value!);
  if (pending?.reminderId === reminderId) pending = null;
}
export function leadClaimReminderDestination(reminder: Reminder, userId: string) {
  if (reminder.recipientId !== userId) return null;
  return { screen: "allLead2", params: { screen: "allLead", params: {
    tabType: "lead", filterMyLeads: true, claimReminderId: reminder.reminderId,
    fromDashboard: false, filterStatus: undefined, dateFilterType: undefined,
  } } };
}
