import React from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import FuzzySearchDropdown from "../../../components/common/FuzzySearchDropdown";
import { statusColorObj } from "../../../utils/data";

const statusAppearance: Record<string, [React.ComponentProps<typeof Feather>["name"], string]> = {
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

function getStatusAppearance(status: string) {
  const appearance = statusAppearance[status];
  if (!appearance) return;
  const [name, color] = appearance;
  const backgroundColor = statusColorObj[status as keyof typeof statusColorObj] ?? `${color}1A`;
  return {
    color,
    icon: (
      <View style={[styles.icon, { backgroundColor }]}>
        <Feather name={name} size={15} color={color} />
      </View>
    ),
  };
}

const statusLabel = (status: Record<string, any>) => status.name;
const statusValue = (status: Record<string, any>) => String(status._id);
const statusSearchTerms = (status: Record<string, any>) => [String(status._id)];

type Props = {
  arrOfObj: Record<string, any>[];
  initialValue?: string | [string];
  disabledItems?: string[];
  disabled?: boolean;
  label?: string;
  error?: string;
  dropdownStyle?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  onChange: (status: string) => void;
};

export default function LeadStatusDropdown({ initialValue, onChange, arrOfObj, disabledItems, disabled = false, ...props }: Props) {
  return (
    <FuzzySearchDropdown
      key={String(initialValue)}
      {...props}
      data={arrOfObj}
      virtualized={false}
      value={typeof initialValue === "string" ? initialValue : initialValue?.[0]}
      getLabel={statusLabel} getValue={statusValue} getSearchTerms={statusSearchTerms}
      disabled={disabled}
      disabledValues={disabledItems}
      placeholder="Select Status"
      searchPlaceholder="Search statuses"
      onChange={status => onChange(String(status._id))}
      getOptionAppearance={getStatusAppearance}
    />
  );
}

const styles = StyleSheet.create({
  icon: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center" },
});
