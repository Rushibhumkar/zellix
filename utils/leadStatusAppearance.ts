import type { ComponentProps } from "react";
import type { Feather } from "@expo/vector-icons";
import { statusColorObj } from "./data";

export type StatusIconName = ComponentProps<typeof Feather>["name"];

const statusAppearance: Record<string, [StatusIconName, string]> = {
  new: ["plus-circle", "#1D4ED8"],
  contacted: ["phone-call", "#0369A1"],
  assign: ["user-plus", "#1D4ED8"],
  re_assigned: ["repeat", "#1D4ED8"],
  followUp_required: ["clock", "#92400E"],
  meeting_done: ["check-circle", "#166534"],
  call_back: ["phone-forwarded", "#92400E"],
  not_able_to_connect: ["phone-off", "#475569"],
  not_interested: ["thumbs-down", "#B91C1C"],
  no_response: ["message-circle", "#475569"],
  meeting_scheduled: ["calendar", "#92400E"],
  claimed: ["user-check", "#166534"],
  wrong_details: ["alert-triangle", "#B91C1C"],
  not_interested_buy_later: ["watch", "#9A3412"],
  lost: ["x-circle", "#B91C1C"],
  active_cold: ["thermometer", "#115E59"],
  active_hot: ["zap", "#9A3412"],
  broker: ["briefcase", "#6B21A8"],
  disqualified: ["slash", "#B91C1C"],
  deal_booked: ["award", "#166534"],
  deal_cancelled: ["x-square", "#B91C1C"],
  nr_event: ["flag", "#3F6212"],
};

export function getLeadStatusAppearance(status: string) {
  const appearance = statusAppearance[status];
  if (!appearance) return undefined;
  const [icon, color] = appearance;
  return {
    icon,
    color,
    backgroundColor: statusColorObj[status as keyof typeof statusColorObj] ?? `${color}1A`,
  };
}
