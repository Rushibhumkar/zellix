import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useDispatch } from "react-redux";
import { useGetMeeting } from "../../hooks/useCRMgetQuerry";
import { setMeetingQueryKey } from "../../redux/userSlice";
import { dubaiCalendarDay, dubaiMeetingDate } from "../../utils/dubaiCalendar";

const WINDOWS = [
  { label: "Today", offset: 0, days: 1 },
  { label: "Tomorrow", offset: 1, days: 1 },
  { label: "Next 7 days", offset: 0, days: 7 },
];

export default function UpcomingMeetings({ refreshing }: { refreshing: boolean }) {
  const [selected, setSelected] = useState(1);
  const { navigate } = useNavigation<any>();
  const dispatch = useDispatch();
  const window = WINDOWS[selected];
  const start = dubaiCalendarDay().add(window.offset, "days");
  const filters = {
    startDate: start.format("YYYY-MM-DD"),
    endDate: start.clone().add(window.days - 1, "days").format("YYYY-MM-DD"),
    status: ["schedule", "reschedule"],
    sort: "scheduleDate" as const,
  };
  const meetings = useGetMeeting({ ...filters, limit: 5 });
  const { refetch } = meetings;

  useEffect(() => {
    if (refreshing) void refetch();
  }, [refreshing, refetch]);

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Upcoming meetings</Text>
      <View style={styles.windows}>
        {WINDOWS.map(({ label }, index) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: selected === index }}
            key={label}
            onPress={() => setSelected(index)}
            style={[styles.chip, selected === index && styles.activeChip]}
          >
            <Text style={styles.chipText}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {meetings.isPending ? <ActivityIndicator /> : meetings.isError ? (
        <Pressable accessibilityRole="button" onPress={() => void meetings.refetch()}>
          <Text style={styles.link}>Could not load meetings. Tap to retry.</Text>
        </Pressable>
      ) : meetings.data.length === 0 ? (
        <Text style={styles.secondary}>No meetings planned for {window.label.toLowerCase()}.</Text>
      ) : (
        <>
          {meetings.data.map((item: any) => {
            const entry = item.meetings?.at(-1);
            const person = entry?.responsibleUserId ?? item.responsibleUserId;
            const name = [person?.name, person?.lastName].filter(Boolean).join(" ");
            const time = entry?.scheduleDate ? new Date(entry.scheduleDate) : null;
            return (
              <Pressable
                accessibilityRole="button"
                key={item._id}
                style={styles.row}
                onPress={() => navigate("MeetingsNavigator", { screen: "MeetingDetails", params: { item } })}
              >
                <Text style={styles.name}>{item.lead?.clientName || "Meeting"}</Text>
                <Text style={styles.secondary}>Meeting of {name || "Unassigned"}</Text>
                {time && Number.isFinite(time.getTime()) && (
                  <Text style={styles.secondary}>{dubaiMeetingDate.format(time)} · Dubai</Text>
                )}
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              dispatch(setMeetingQueryKey(filters));
              navigate("MeetingsNavigator", { screen: "AllMeetings" });
            }}
          >
            <Text style={styles.link}>View meetings</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { margin: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, gap: 12, backgroundColor: "#FFFFFF" },
  heading: { color: "#0F172A", fontSize: 17, fontWeight: "600" },
  windows: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: "#F1F5F9", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 },
  activeChip: { backgroundColor: "#DBEAFE" },
  chipText: { color: "#1E3A5F", fontSize: 13 },
  row: { borderTopWidth: 1, borderTopColor: "#E2E8F0", paddingTop: 10, gap: 3 },
  name: { color: "#0F172A", fontWeight: "600" },
  secondary: { color: "#475569", fontSize: 13 },
  link: { color: "#2459A8", fontWeight: "600" },
});
