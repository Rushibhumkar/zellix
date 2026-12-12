import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import DropdownRNE from "../../myComponents/DropdownRNE/DropdownRNE";
import CustomText from "../../myComponents/CustomText/CustomText";
import { axiosInstance } from "../../services/authApi/axiosInstance";
import { canViewEmployeeOption, employeeOptionLabel, type AssigneeOption } from "../../utils/leadAssigneeOptions";
import { meetingId } from "../../utils/meetingLifecycle";

type Person = AssigneeOption & { _id: string };

export default function ResponsiblePersonSelect({
  current,
  selectedId,
  userId,
  role,
  onChange,
  loadingCurrent = false,
}: {
  current?: Person;
  selectedId?: string;
  userId: string;
  role?: string;
  onChange: (id: string) => void;
  loadingCurrent?: boolean;
}) {
  const query = useQuery({
    queryKey: ["meetingResponsibleOptions", userId, role],
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => {
      const { data } = await axiosInstance.get(
        "/api/meeting/responsible-options",
        { signal },
      );
      return (data?.data || []) as Person[];
    },
  });
  const loadingOptions = Boolean(userId) && query.isPending;
  const currentId = meetingId(current);
  const isLoading = (loadingCurrent || loadingOptions) && !currentId;
  const selectedValue = selectedId || currentId;
  const options = (query.data || [])
    .filter((person) => canViewEmployeeOption(person, role))
    .map((person) => ({
      _id: meetingId(person),
      name: employeeOptionLabel(person, meetingId(person)),
    }));
  const selectedInOptions = options.some((person) => person._id === selectedValue);
  const placeholder = !selectedInOptions && current && currentId === selectedValue
    ? employeeOptionLabel(current, "Select responsible person")
    : "Select responsible person";
  const disabled =
    !userId || loadingCurrent || loadingOptions || Boolean(query.error);

  return (
    <View style={styles.container}>
      {isLoading ? (
        <>
          <CustomText color="#64748B">Responsible person</CustomText>
          <View style={styles.loading}>
            <ActivityIndicator
              color="#2E67BE"
              accessibilityLabel={
                loadingCurrent
                  ? "Loading responsible person"
                  : "Loading eligible users"
              }
            />
            <CustomText color="#64748B">
              {loadingCurrent
                ? "Loading responsible person…"
                : "Loading eligible users…"}
            </CustomText>
          </View>
        </>
      ) : (
        <DropdownRNE
          key={selectedValue}
          label="Responsible person"
          placeholder={placeholder}
          searchPlaceholder="Search users"
          arrOfObj={options}
          initialValue={selectedInOptions ? selectedValue : ""}
          onChange={(value) => onChange(String(value))}
          disabled={disabled}
          isSearch
          mode="modal"
          // popupMaxHeight={200}
        />
      )}
      {!isLoading && loadingOptions && (
        <View style={styles.loading}>
          <ActivityIndicator
            size="small"
            color="#2E67BE"
            accessibilityLabel="Loading eligible users"
          />
          <CustomText color="#64748B">Loading eligible users…</CustomText>
        </View>
      )}
      {!isLoading && query.isError && (
        <CustomText color="#B91C1C">Unable to load eligible users.</CustomText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 15 },
  loading: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
