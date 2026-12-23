import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import CustomText from "../../myComponents/CustomText/CustomText";
import { color } from "../../const/color";
import { FollowUpsContent, useTodayFollowUps } from "./FollowUpsCard";
import {
  UpcomingMeetingsContent,
  useUpcomingMeetingsData,
} from "./UpcomingMeetings";

type HighlightTab = "followups" | "meetings" | null;

export default function QuickDashboardHighlights({
  refreshing,
  canViewMeetings,
}: {
  refreshing: boolean;
  canViewMeetings: boolean;
}) {
  const [activeTab, setActiveTab] = useState<HighlightTab>(null);
  const followUps = useTodayFollowUps(refreshing);
  const upcomingMeetings = useUpcomingMeetingsData(refreshing, canViewMeetings);

  const toggleTab = (tab: Exclude<HighlightTab, null>) => {
    setActiveTab((current) => (current === tab ? null : tab));
  };

  const showFollowUps = followUps.dueTodayReminders.length > 0;
  const followUpsActive = showFollowUps && activeTab === "followups";
  const meetingsActive = canViewMeetings && activeTab === "meetings";
  const showMeetings = canViewMeetings && (upcomingMeetings.meetingCount > 0 || meetingsActive);

  if (!showFollowUps && !showMeetings) return null;

  return (
    <View style={styles.container}>
      <View style={styles.pillRow}>
        {showFollowUps && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: followUpsActive }}
            onPress={() => toggleTab("followups")}
            style={({ pressed }) => [
              styles.pill,
              followUpsActive && styles.pillActiveBlue,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.iconBadge, styles.followUpIconBg]}>
              <Feather name="clock" size={11} color={color.mainTxtColor} />
            </View>
            <CustomText style={styles.pillLabel} numberOfLines={1}>
              Today's Follow-ups
            </CustomText>
            {!followUps.isLoading && (
              <View
                style={[
                  styles.countPill,
                  followUpsActive ? styles.countPillActiveBlue : styles.countPillBlue,
                ]}
              >
                <CustomText
                  style={[
                    styles.countText,
                    { color: followUpsActive ? "#FFFFFF" : color.mainTxtColor },
                  ]}
                >
                  {followUps.dueTodayReminders.length}
                </CustomText>
              </View>
            )}
            <Feather
              name={followUpsActive ? "chevron-up" : "chevron-down"}
              size={13}
              color={color.mainTxtColor}
            />
          </Pressable>
        )}

        {showMeetings && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: meetingsActive }}
            onPress={() => toggleTab("meetings")}
            style={({ pressed }) => [
              styles.pill,
              meetingsActive && styles.pillActiveGreen,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.iconBadge, styles.meetingIconBg]}>
              <Feather name="calendar" size={11} color="#00B96B" />
            </View>
            <CustomText
              style={[styles.pillLabel, meetingsActive && { color: "#008F52" }]}
              numberOfLines={1}
            >
              Upcoming Meetings
            </CustomText>
            {!upcomingMeetings.meetings.isPending && (
              <View
                style={[
                  styles.countPill,
                  meetingsActive ? styles.countPillActiveGreen : styles.countPillGreen,
                ]}
              >
                <CustomText
                  style={[
                    styles.countText,
                    { color: meetingsActive ? "#FFFFFF" : "#008F52" },
                  ]}
                >
                  {upcomingMeetings.meetingCount}
                </CustomText>
              </View>
            )}
            <Feather
              name={meetingsActive ? "chevron-up" : "chevron-down"}
              size={13}
              color={meetingsActive ? "#008F52" : color.mainTxtColor}
            />
          </Pressable>
        )}
        {(!showFollowUps || !showMeetings) && <View style={styles.emptyPillSlot} />}
      </View>

      {followUpsActive && (
        <View style={styles.drawerCard}>
          <FollowUpsContent
            dueTodayReminders={followUps.dueTodayReminders}
            visibleReminders={followUps.visibleReminders}
            isLoading={followUps.isLoading}
          />
        </View>
      )}

      {meetingsActive && (
        <View style={styles.drawerCard}>
          <UpcomingMeetingsContent {...upcomingMeetings} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: -6,
    marginBottom: 6,
  },
  pillRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 2,
    gap: 8,
    alignItems: "center",
  },
  emptyPillSlot: {
    flex: 1,
  },
  pill: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  pillActiveBlue: {
    borderColor: color.mainTxtColor,
    backgroundColor: "#F0F6FF",
  },
  pillActiveGreen: {
    borderColor: "#00B96B",
    backgroundColor: "#ECFDF5",
  },
  pressed: {
    opacity: 0.78,
  },
  iconBadge: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  followUpIconBg: {
    backgroundColor: "#E8F1FD",
  },
  meetingIconBg: {
    backgroundColor: "#E8FFF3",
  },
  pillLabel: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "600",
    color: color.mainTxtColor,
  },
  countPill: {
    borderRadius: 999,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  countPillBlue: {
    backgroundColor: "#E8F1FD",
  },
  countPillActiveBlue: {
    backgroundColor: color.mainTxtColor,
  },
  countPillGreen: {
    backgroundColor: "#E8FFF3",
  },
  countPillActiveGreen: {
    backgroundColor: "#00B96B",
  },
  countText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  drawerCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
});
