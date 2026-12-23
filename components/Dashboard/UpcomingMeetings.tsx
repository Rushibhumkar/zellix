import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useDispatch } from "react-redux";
import { color } from "../../const/color";
import { useGetMeeting } from "../../hooks/useCRMgetQuerry";
import { setMeetingQueryKey } from "../../redux/userSlice";
import { dubaiCalendarDay, dubaiMeetingDate } from "../../utils/dubaiCalendar";

const WINDOWS = [
  { label: "Today", offset: 0, days: 1 },
  { label: "Tomorrow", offset: 1, days: 1 },
  { label: "Next 7 days", offset: 0, days: 7 },
];

export function useUpcomingMeetingsData(
  refreshing: boolean,
  enabled = true,
) {
  const [selected, setSelected] = useState(1);
  const window = WINDOWS[selected];
  const start = dubaiCalendarDay().add(window.offset, "days");
  const filters = {
    startDate: start.format("YYYY-MM-DD"),
    endDate: start.clone().add(window.days - 1, "days").format("YYYY-MM-DD"),
    status: ["schedule", "reschedule"],
    sort: "scheduleDate" as const,
  };
  const meetings = useGetMeeting({ ...filters, limit: 5, enabled });
  const { refetch } = meetings;
  const meetingCount =
    typeof meetings.totalCount === "number"
      ? meetings.totalCount
      : meetings.data.length;

  useEffect(() => {
    if (enabled && refreshing) void refetch();
  }, [enabled, refreshing, refetch]);

  return { selected, setSelected, window, filters, meetings, meetingCount };
}

export function UpcomingMeetingsContent({
  selected,
  setSelected,
  window,
  filters,
  meetings,
}: Omit<ReturnType<typeof useUpcomingMeetingsData>, "meetingCount">) {
  const { navigate } = useNavigation<any>();
  const dispatch = useDispatch();

  return (
    <View style={styles.expandedContent}>
      <View style={styles.filterHeaderRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.windows}
          style={styles.windowsScroll}
        >
          {WINDOWS.map(({ label }, index) => (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: selected === index }}
              key={label}
              onPress={() => setSelected(index)}
              style={[styles.chip, selected === index && styles.activeChip]}
            >
              <Text style={[styles.chipText, selected === index && styles.activeChipText]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            dispatch(setMeetingQueryKey(filters));
            navigate("MeetingsNavigator", { screen: "AllMeetings" });
          }}
          style={styles.viewAll}
        >
          <Text style={styles.link}>View meetings</Text>
          <Feather name="chevron-right" size={13} color={color.mainTxtColor} />
        </Pressable>
      </View>
      {meetings.isPending ? <ActivityIndicator size="small" color={color.mainTxtColor} /> : meetings.isError ? (
        <Pressable accessibilityRole="button" onPress={() => void meetings.refetch()}>
          <Text style={styles.link}>Could not load meetings. Tap to retry.</Text>
        </Pressable>
      ) : meetings.data.length === 0 ? (
        <Text style={styles.secondary}>No meetings planned for {window.label.toLowerCase()}.</Text>
      ) : (
        <View style={styles.list}>
          {meetings.data.map((item: any) => {
            const entry = item.meetings?.at(-1);
            const person = entry?.responsibleUserId ?? item.responsibleUserId;
            const name = [person?.name, person?.lastName].filter(Boolean).join(" ");
            const time = entry?.scheduleDate ? new Date(entry.scheduleDate) : null;
            return (
              <Pressable
                accessibilityRole="button"
                key={item._id}
                style={({ pressed }) => [styles.rowCard, pressed && styles.pressed]}
                onPress={() => navigate("MeetingsNavigator", { screen: "MeetingDetails", params: { item } })}
              >
                <View style={styles.rowTop}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.lead?.clientName || "Meeting"}
                  </Text>
                  {time && Number.isFinite(time.getTime()) && (
                    <View style={styles.timeBadge}>
                      <Text style={styles.timeBadgeText}>
                        {dubaiMeetingDate.format(time)}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.rowBottom}>
                  <Text style={styles.secondary} numberOfLines={1}>
                    Meeting of {name || "Unassigned"}
                  </Text>
                  <Feather name="chevron-right" size={14} color="#64748B" />
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function UpcomingMeetings({ refreshing }: { refreshing: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const data = useUpcomingMeetingsData(refreshing);

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.headerRow}
      >
        <Text style={styles.heading} numberOfLines={1}>
          {data.meetings.isPending
            ? "Upcoming Meetings"
            : `Upcoming Meetings (${data.meetingCount})`}
        </Text>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={color.mainTxtColor}
        />
      </Pressable>
      {expanded && <UpcomingMeetingsContent {...data} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, backgroundColor: "#FFFFFF" },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  heading: { color: color.mainTxtColor, fontSize: 14, fontWeight: "700", flex: 1 },
  expandedContent: { gap: 8 },
  filterHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  windowsScroll: { flex: 1 },
  windows: { flexDirection: "row", gap: 6, alignItems: "center" },
  chip: { backgroundColor: "#F1F5F9", borderRadius: 7, paddingVertical: 5, paddingHorizontal: 8 },
  activeChip: { backgroundColor: "#DBEAFE" },
  chipText: { color: "#475569", fontSize: 11.5, fontWeight: "600" },
  activeChipText: { color: color.mainTxtColor },
  viewAll: { flexDirection: "row", alignItems: "center", gap: 2, flexShrink: 0 },
  list: { gap: 6 },
  rowCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: "#E6EDF5",
    borderLeftColor: "#00B96B",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },
  pressed: { opacity: 0.72 },
  rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  name: { flex: 1, color: "#1E293B", fontSize: 13.5, fontWeight: "700" },
  timeBadge: { backgroundColor: "#E8FFF3", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  timeBadgeText: { color: "#008F52", fontSize: 10.5, fontWeight: "600" },
  rowBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  secondary: { flex: 1, color: "#475569", fontSize: 12 },
  link: { color: color.mainTxtColor, fontSize: 12, fontWeight: "700" },
});
