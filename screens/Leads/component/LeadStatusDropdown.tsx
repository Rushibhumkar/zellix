import React from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import FuzzySearchDropdown from "../../../components/common/FuzzySearchDropdown";
import { getLeadStatusAppearance } from "../../../utils/leadStatusAppearance";

function getStatusAppearance(status: string) {
  const appearance = getLeadStatusAppearance(status);
  if (!appearance) return;
  const { icon: name, color, backgroundColor } = appearance;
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
