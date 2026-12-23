import { canViewEmployeeOption, employeeOptionLabel, type AssigneeOption } from "../../utils/leadAssigneeOptions";
import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import DropdownRNE from "../../myComponents/DropdownRNE/DropdownRNE";
import CustomBtn from "../../myComponents/CustomBtn/CustomBtn";
import {
  assigningUser,
  getHrLeadAssignOptions,
  leadAssignById,
} from "../../services/rootApi/leadApi";
import { checkPermission } from "../../utils/commonFunctions";
import { queryKeyCRM } from "../../utils/queryKeys";

export function canAssignCrmRecords(
  permission: Record<string, any>,
  type: string | undefined,
  role?: string,
) {
  if (!role || role === "agent") return false;
  const module = type === "calling_data" ? "CallingData" : "Leads";
  return (
    checkPermission(permission, module, "assign", role) ||
    (module === "CallingData" &&
      permission.CallingData?.assign === undefined &&
      checkPermission(permission, "Leads", "assign", role))
  );
}

interface AssignmentProps {
  selected: string[];
  visible: boolean;
  type?: string;
  userId?: string;
  role?: string;
  hasPersonal?: boolean;
  hasDealBooked?: boolean;
  assignRecords?: (ids: string[], assignee: string, asFresh: boolean) => Promise<{ data: { message?: string } }>;
  onClose: () => void;
  onAssigned: (message: string) => void;
}

interface AssignmentMember extends AssigneeOption {
  _id?: string;
  id?: string;
  value?: string;
  label?: string;
  role?: string;
  disabledReason?: string;
}

interface AssignmentOptionProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
}

function AssignmentOption({
  title,
  description,
  checked,
  onChange,
  disabled,
}: AssignmentOptionProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={styles.option}
    >
      <View style={[styles.checkbox, checked && styles.checked]}>
        {checked && <Text style={styles.checkmark}>✓</Text>}
      </View>
      <View style={styles.optionText}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
    </Pressable>
  );
}

export default function MultipleLeadAssign({
  selected,
  visible,
  type = "lead",
  userId,
  role,
  hasPersonal,
  hasDealBooked,
  assignRecords,
  onClose,
  onAssigned,
}: AssignmentProps) {
  const queryClient = useQueryClient();
  const [assign, setAssign] = useState("");
  const [includePersonalLeads, setIncludePersonalLeads] = useState(false);
  const [includeDealBooked, setIncludeDealBooked] = useState(false);
  const [assignAsFresh, setAssignAsFresh] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const isHr = role === "hr";
  const canIncludeProtectedRecords = role === "sup_admin" || role === "sub_admin";
  const recordLabel =
    assignRecords ? selected.length === 1 ? "Record" : "Records"
      : type === "calling_data"
      ? "Calling Data"
      : selected.length === 1
        ? "Lead"
        : "Leads";

  const members = useQuery<AssignmentMember[]>({
    queryKey: ["leadAssignmentMembers", userId, role, isHr ? type : undefined],
    queryFn: async () =>
      isHr
        ? getHrLeadAssignOptions(type)
        : ((await assigningUser({}))?.data ?? []),
    enabled: visible && !!userId,
  });

  const options = (members.data ?? [])
    .filter((member) => canViewEmployeeOption(member, role))
    .map((member) => ({
      ...member,
      value: member.id ?? member._id ?? member.value,
      label: employeeOptionLabel(member),
    }))
    .filter((member) => member.label && member.value)
    .map((member) => ({
      ...member,
      label: member.role
        ? `${member.label} (${member.role === "hr" ? "HR" : member.role.replace(/^sup_/, "super_").replace(/_/g, " ")})`
        : member.label,
    }));
  const validAssignee = options.some(
    (option) => option.value === assign && !option.disabledReason,
  );

  useEffect(() => {
    if (!visible) {
      setAssign("");
      setIncludePersonalLeads(false);
      setIncludeDealBooked(false);
      setAssignAsFresh(false);
      setError("");
    }
  }, [visible]);

  const handleSubmit = async () => {
    if (
      submitting.current ||
      !validAssignee ||
      !selected.length ||
      members.isError
    )
      return;
    submitting.current = true;
    setIsSaving(true);
    setError("");
    let message: string;
    try {
      const { data } = await (assignRecords ? assignRecords(selected, assign, assignAsFresh) : leadAssignById(
        {
          leads: selected,
          assign,
          assignAsFresh,
          includePersonalLeads: canIncludeProtectedRecords && includePersonalLeads,
          includeDealBooked: canIncludeProtectedRecords && includeDealBooked,
        },
        type,
      ));
      message = data?.message || "Assignment completed";
    } catch (err) {
      const response = err?.response?.data;
      setError(
        response?.message ||
          (typeof response === "string" ? response : err?.message) ||
          "Assignment failed.",
      );
      return;
    } finally {
      submitting.current = false;
      setIsSaving(false);
    }

    onClose();
    onAssigned(message);
    void queryClient.invalidateQueries({ queryKey: [queryKeyCRM.getLead] });
    void queryClient.invalidateQueries({ queryKey: ["leadFolders"] });
    for (const leadId of selected) {
      void queryClient.invalidateQueries({
        queryKey: ["getLeadDetailById", leadId],
      });
      void queryClient.invalidateQueries({ queryKey: ["leadHistory", leadId] });
    }
  };

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible
      onRequestClose={() => !submitting.current && onClose()}
      animationType="fade"
    >
      <View style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Text style={styles.title}>Assign {recordLabel}</Text>
          <Text style={styles.subtitle}>
            Assign {selected.length} selected{" "}
            {selected.length === 1 ? "record" : "records"} to a team member.
          </Text>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={styles.scroll}
            contentContainerStyle={styles.content}
          >
            <DropdownRNE
              label="Select Team Member"
              placeholder="Select Team Member"
              arrOfObj={options}
              keyValueShowInBox="label"
              keyValueGetOnSelect="value"
              onChange={(value) => setAssign(String(value ?? ""))}
              initialValue={assign}
              disabled={
                isSaving ||
                members.isPending ||
                members.isError ||
                !options.length
              }
              isSearch
              mode="modal"
            />
            {members.isPending && (
              <Text style={styles.description}>Loading team members…</Text>
            )}
            {members.isError && (
              <Pressable
                accessibilityRole="button"
                onPress={() => void members.refetch()}
              >
                <Text style={styles.error}>
                  Could not load team members. Tap to retry.
                </Text>
              </Pressable>
            )}
            {!members.isPending && !members.isError && !options.length && (
              <Text style={styles.description}>
                No eligible team members found.
              </Text>
            )}
            {hasPersonal && (
              <Text style={styles.warning}>
                {canIncludeProtectedRecords && includePersonalLeads
                  ? "Selected Personal records will be included."
                  : "Personal records are protected and will be skipped."}
              </Text>
            )}
            {canIncludeProtectedRecords && (
              <AssignmentOption
                title="Include personal leads"
                description="Allow selected Personal records to be assigned. They remain Personal."
                checked={includePersonalLeads}
                onChange={setIncludePersonalLeads}
                disabled={isSaving}
              />
            )}
            {hasDealBooked && (
              <Text style={styles.warning}>
                {canIncludeProtectedRecords && includeDealBooked
                  ? "Selected Deal Booked records will be included."
                  : "Deal Booked records are protected and will be skipped."}
              </Text>
            )}
            {canIncludeProtectedRecords && (
              <AssignmentOption
                title="Include Deal Booked leads"
                description="Allow selected Deal Booked records to be assigned."
                checked={includeDealBooked}
                onChange={setIncludeDealBooked}
                disabled={isSaving}
              />
            )}
            <AssignmentOption
              title="Assign as fresh lead"
              description={assignRecords
                ? "Hide previous notes, follow-ups, status history and activities from the new assignee."
                : "Hide previous notes, follow-ups, status history and activities from the new member. Only Super Admin and Sub Admin can see all previous history. Leave unchecked to share existing history."}
              checked={assignAsFresh}
              onChange={assignRecords ? () => setAssignAsFresh(true) : setAssignAsFresh}
              disabled={isSaving}
            />
            {assignRecords && (
              <AssignmentOption
                title="Assign with existing history"
                description="Give the new assignee access to previous notes, follow-ups, status history and activities."
                checked={!assignAsFresh}
                onChange={() => setAssignAsFresh(false)}
                disabled={isSaving}
              />
            )}
            <Text style={styles.info}>
              The selected team member will be notified and assigned records
              will appear in their list.
            </Text>
            {!!error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            )}
          </ScrollView>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={isSaving}
              onPress={onClose}
              style={styles.cancel}
            >
              <Text style={styles.optionTitle}>Cancel</Text>
            </Pressable>
            <CustomBtn
              title={isSaving ? "Assigning…" : `Assign ${recordLabel}`}
              containerStyle={styles.submit}
              textStyle={styles.submitText}
              disabled={
                !validAssignee ||
                !selected.length ||
                members.isError ||
                isSaving
              }
              onPress={handleSubmit}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: "#0007",
  },
  dialog: {
    backgroundColor: "white",
    borderRadius: 18,
    maxHeight: "90%",
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    padding: 16,
  },
  title: { color: "#0F172A", fontSize: 20, fontWeight: "600" },
  subtitle: { color: "#475569", fontSize: 13, marginTop: 4, marginBottom: 12 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 10, paddingBottom: 4 },
  option: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
  },
  optionText: { flex: 1 },
  optionTitle: { color: "#0F172A", fontSize: 13, fontWeight: "500" },
  description: { color: "#475569", fontSize: 13, marginTop: 3, lineHeight: 18 },
  checkbox: {
    width: 19,
    height: 19,
    borderWidth: 1,
    borderColor: "#64748B",
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  checked: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  checkmark: { color: "white", fontSize: 13, fontWeight: "700" },
  warning: {
    fontSize: 13,
    color: "#92400E",
    backgroundColor: "#FFFBEB",
    padding: 10,
    borderRadius: 8,
  },
  info: {
    fontSize: 13,
    color: "#475569",
    backgroundColor: "#F1F5F9",
    padding: 10,
    borderRadius: 8,
  },
  error: { fontSize: 13, color: "#B91C1C" },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  cancel: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
  },
  submit: { flex: 1.5 },
  submitText: { fontSize: 16, fontWeight: "500" },
});
