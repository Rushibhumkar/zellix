import React, { useContext, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { BottomTabBarHeightContext } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { hasAndroidNativeTabs, hasCRMGlassTabs } from "../../navigation/CRMGlassTabBar";

type Action = { label: string; icon: React.ComponentProps<typeof Feather>["name"]; onPress: () => void; destructive?: boolean };

export function selectedRecordsLabel(count: number, callingData = false) {
  return `${count} ${callingData ? "record" : "lead"}${count === 1 ? "" : "s"} selected`;
}

export default function LeadSelectionActions({
  count,
  callingData,
  onAssign,
  onStatus,
  onDelete,
  onInvite,
  onFolder,
  onClear,
}: {
  count: number;
  callingData?: boolean;
  onAssign?: () => void;
  onStatus?: () => void;
  onDelete?: () => void;
  onInvite?: () => void;
  onFolder?: () => void;
  onClear?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const tabHeight = useContext(BottomTabBarHeightContext) ?? 0;
  const [moreOpen, setMoreOpen] = useState(false);
  const tabOffset = tabHeight
    ? hasAndroidNativeTabs ? 0 : tabHeight + (hasCRMGlassTabs ? 0 : Math.max(0, insets.bottom + (Platform.OS === "ios" ? -20 : 5)))
    : insets.bottom;
  const extraActions: Action[] = [
    ...(onInvite ? [{ label: "Send RSVP invitation", icon: "user-plus" as const, onPress: onInvite }] : []),
    ...(onFolder ? [{ label: "Add to folder", icon: "folder-plus" as const, onPress: onFolder }] : []),
  ];
  const actions: Action[] = [
    ...(onAssign ? [{ label: "Assign", icon: "user-check" as const, onPress: onAssign }] : []),
    ...(onStatus ? [{ label: "Status", icon: "edit-2" as const, onPress: onStatus }] : []),
    ...(onDelete ? [{ label: "Delete", icon: "trash-2" as const, onPress: onDelete, destructive: true }] : []),
    ...(extraActions.length ? [{ label: "More", icon: "more-horizontal" as const, onPress: () => setMoreOpen((open) => !open) }] : []),
  ];

  return (
    <View style={[styles.bar, { marginBottom: tabOffset }]}>
      <View style={styles.heading}>
        <Text style={styles.count} accessibilityLiveRegion="polite">{selectedRecordsLabel(count, callingData)}</Text>
        {onClear && <Pressable accessibilityRole="button" accessibilityLabel="Clear selection" onPress={onClear} hitSlop={8}>
          <Feather name="x" size={20} color="#475569" />
        </Pressable>}
      </View>
      {moreOpen && extraActions.map(({ label, icon, onPress }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          style={styles.extra}
          onPress={() => { setMoreOpen(false); onPress(); }}
        >
          <Feather name={icon} size={17} color="#2E67BE" />
          <Text style={styles.extraLabel}>{label}</Text>
        </Pressable>
      ))}
      <View style={styles.row}>
        {actions.map(({ label, icon, onPress, destructive }) => {
          const tint = destructive ? "#B91C1C" : "#2459A7";
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={label === "Status" ? "Change status" : label}
              accessibilityState={label === "More" ? { expanded: moreOpen } : undefined}
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              onPress={onPress}
            >
              <Feather name={icon} size={19} color={tint} />
              <Text style={[styles.label, { color: tint }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF",
    paddingHorizontal: 12, paddingTop: 7, paddingBottom: 5,
  },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  count: { color: "#334155", fontSize: 13, fontWeight: "700" },
  row: { flexDirection: "row", gap: 4 },
  action: { flex: 1, minHeight: 46, borderRadius: 8, justifyContent: "center", alignItems: "center", paddingVertical: 4, gap: 3 },
  pressed: { backgroundColor: "#EFF6FF" },
  label: { fontSize: 11, fontWeight: "600", textAlign: "center" },
  extra: { minHeight: 43, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 8 },
  extraLabel: { fontSize: 14, color: "#334155" },
});
