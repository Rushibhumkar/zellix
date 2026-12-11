import { attendanceUserName, attendanceSummary, attendanceProgressLabel, AttendanceDisplaySummary, formatAttendanceDuration, attendanceSourceIcon, attendanceSourceLabel } from "../../utils/attendanceDisplay";
import {
  ScrollView,
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import React from "react";
import { Feather } from "@expo/vector-icons";
import moment from "moment";

import CustomText from "../../myComponents/CustomText/CustomText";
import {
  statusAttend,
  statusColorAttend,
} from "../../utils/hrmKeysMatchToBE";

import { color } from "../../const/color";
import { shadowPrimaryColor } from "../../const/globalStyle";
import SlideFadeIn from "../../utils/animations/SlideFadeIn";

export interface TRowAttendance {
  containerStyle?: StyleProp<ViewStyle>;
  action?: React.ReactNode;
  personal?: boolean;

  onPress: () => void;

  item: {
    displaySummary?: AttendanceDisplaySummary;
    name?: string;
    lastName?: string;
    role?: string;
    punchedInType?: string;
    punchedOutType?: string;
    punchedIn?: string;
    punchedOut?: string;
    workDate?: string;
    status: string;
    lateMinutes?: number;
    workMinutes?: number;
    visitCount?: number;
    reviewFlags?: string[];
    createdAt: string;
    issue: boolean;
    resolve: boolean;
  };
}

const RowAttendance = ({ containerStyle, onPress, item, action, personal }: TRowAttendance) => {
  const summary = attendanceSummary(item);
  const progressLabel = attendanceProgressLabel(summary);
  const attendanceDate = item.workDate || item.createdAt;
  const date = attendanceDate ? moment(attendanceDate) : null;
  const dateLabel = date?.isValid() ? date.locale("en").format("D MMM YYYY") : "—";
  const needsReview = !!item.reviewFlags?.length;
  const statusText = statusAttend[item.status] || "—";
  const statusTint = item.status === "present" ? "#15803D" : statusColorAttend[item.status] || color.mainTxtColor;
  const formatTime = (value?: string) => {
    const time = value ? moment(value) : null;
    return time?.isValid() ? time.format("hh:mm A") : "—";
  };
  return (
    <SlideFadeIn>
      <View style={[styles.card, containerStyle]}>
      <View style={styles.cardContent}>
        <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        <View style={styles.topRow}>
          <View style={styles.leftSection}>
            <View style={styles.avatar}>
              {personal ? (
                <Feather name="calendar" size={15} color="#2D67C6" />
              ) : (
                <CustomText style={styles.avatarText}>
                  {attendanceUserName(item)?.charAt(0)?.toUpperCase()}
                </CustomText>
              )}
            </View>
            <View style={styles.identityDetails}>
              <CustomText style={styles.userName}>
                {personal ? dateLabel : attendanceUserName(item)}
              </CustomText>
            </View>
          </View>
          {!personal && (
            <View style={styles.dateInline}>
              <Feather name="calendar" size={10} color="#64748B" />
              <CustomText style={styles.dateText}>{dateLabel}</CustomText>
            </View>
          )}
        </View>
        </TouchableOpacity>

        <ScrollView
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          alwaysBounceVertical={false}
          alwaysBounceHorizontal={false}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.badgeScroller}
          contentContainerStyle={styles.badgeRow}
        >
          {typeof item.visitCount === "number" && item.visitCount > 0 && (
            <View style={[styles.statusBadge, styles.visitBadge]}>
              <CustomText style={[styles.statusText, styles.visitBadgeText]}>
                {item.visitCount} {item.visitCount === 1 ? "visit" : "visits"}
              </CustomText>
            </View>
          )}
          <View style={[styles.statusBadge, { backgroundColor: statusTint + "18" }]}>
            <CustomText style={[styles.statusText, { color: statusTint }]}>{statusText}</CustomText>
          </View>
          {item.status === "present" && (item.lateMinutes ?? 0) > 0 && (
            <View style={[styles.statusBadge, { backgroundColor: "#FEF3C7" }]}>
              <CustomText style={[styles.statusText, { color: "#92400E" }]}>Late · {formatAttendanceDuration(item.lateMinutes)}</CustomText>
            </View>
          )}
          {needsReview && (
            <View style={[styles.statusBadge, { backgroundColor: "#FEF3C7" }]}>
              <CustomText style={[styles.statusText, { color: "#92400E" }]}>Needs Review</CustomText>
            </View>
          )}
          {summary.checkOutDerived && (
            <View style={[styles.statusBadge, { backgroundColor: "#FEF3C7" }]}>
              <CustomText style={[styles.statusText, { color: "#92400E" }]}>
                {summary.checkOutExplanation || "Last Visit Out used as checkout"}
              </CustomText>
            </View>
          )}
          {item.issue && (
            <View style={[styles.statusBadge, { backgroundColor: item.resolve ? "#DCFCE7" : "#FEE2E2" }]}>
              <CustomText style={[styles.statusText, { color: item.resolve ? "#15803D" : "#B91C1C" }]}>
                {item.resolve ? "Issue resolved" : "Issue open"}
              </CustomText>
            </View>
          )}
        </ScrollView>

        <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        <View style={styles.middleRow}>
          {([
            ["log-in", "Check In", summary.checkInAt, summary.checkInSource],
            ["log-out", "Check Out", summary.checkOutAt, summary.checkOutSource],
          ] as const).map(([icon, label, value, source]) => (
            <View key={label} style={styles.infoItem}>
              <Feather name={icon} size={14} color="#2D67C6" />
              <View style={styles.punchDetails}>
                {!!value && <View accessible accessibilityLabel={source} style={styles.sourceBadge}>
                  <Feather name={attendanceSourceIcon(source)} size={11} color="#245AA9" />
                  <CustomText numberOfLines={1} style={styles.sourceBadgeText}>{attendanceSourceLabel(source)}</CustomText>
                </View>}
                <CustomText style={styles.roleText}>{label}</CustomText>
                <CustomText style={styles.infoText}>{formatTime(value)}</CustomText>

              </View>
            </View>
          ))}
        </View>
        {progressLabel && <CustomText style={{ color: "#245AA9", fontSize: 11 }}>{progressLabel}</CustomText>}
        </TouchableOpacity>
      </View>
      {action && <View style={styles.actionCorner}>{action}</View>}
      </View>
    </SlideFadeIn>
  );
};

export default RowAttendance;

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E6ECF5",
    marginTop: 8,
    ...shadowPrimaryColor,
  },

  cardContent: { padding: 10 },
  actionCorner: {
    alignSelf: "flex-end",
    marginHorizontal: 10,
    marginBottom: 10,
  },
  identityDetails: { flex: 1, minWidth: 0, gap: 4 },
  badgeScroller: { marginTop: 8, width: "100%", flexGrow: 0 },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "nowrap",
    alignItems: "center",
    gap: 4,
    paddingRight: 2,
    paddingBottom: 6,
  },
  visitBadge: { backgroundColor: "#EEF4FF", paddingHorizontal: 7 },
  visitBadgeText: { color: "#245AA9" },

  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EEF4FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },

  avatarText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2D67C6",
  },

  userName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
    textTransform: "capitalize",
  },
  roleText: {
    fontSize: 11,
    color: "#64748B",
  },

  statusText: {
    fontSize: 10,
    fontWeight: "700",
  },

  sourceBadge: { flexDirection: "row", alignItems: "center", gap: 3, alignSelf: "flex-end", maxWidth: "100%", backgroundColor: "#E0EDFF", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 7 },
  sourceBadgeText: { fontSize: 10, fontWeight: "600", color: "#245AA9", flexShrink: 1 },
  punchDetails: { flex: 1, minWidth: 0, gap: 2 },
  middleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    gap: 8,
  },

  infoItem: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },

  infoText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E293B",
    fontVariant: ["tabular-nums"],
  },

  dateText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },

  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  leftSection: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
    minWidth: 0,
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    alignSelf: "flex-start",
    flexShrink: 0,
  },

  dateInline: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    flexShrink: 0,
    maxWidth: "45%",
    marginLeft: 8,
    gap: 4,
  },
});
