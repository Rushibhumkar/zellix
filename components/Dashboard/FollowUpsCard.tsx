import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import moment from "moment";
import { color } from "../../const/color";
import CustomText from "../../myComponents/CustomText/CustomText";
import { shadowPrimaryColor } from "../../const/globalStyle";
import { useGetAllReminders } from "../../services/rootApi/remaindersApi";
import { statusObj } from "../../utils/data";
import { getLeadStatusAppearance } from "../../utils/leadStatusAppearance";

export const useTodayFollowUps = (onRefresh?: boolean) => {
  const { data, isLoading, refetch } = useGetAllReminders({
    filter: "upcoming",
    limit: 20,
  });

  useEffect(() => {
    if (onRefresh) {
      refetch();
    }
  }, [onRefresh, refetch]);

  const reminders = data?.pages?.flatMap((page: any) => page?.data || []) || [];

  const dueTodayReminders = reminders
    .filter((item: any) =>
      moment(item?.reminderTime).isSameOrBefore(moment().endOf("day")),
    )
    .sort(
      (a: any, b: any) =>
        moment(a?.reminderTime).valueOf() - moment(b?.reminderTime).valueOf(),
    );

  return {
    dueTodayReminders,
    visibleReminders: dueTodayReminders.slice(0, 3),
    isLoading,
  };
};

export const FollowUpsContent = ({
  dueTodayReminders,
  visibleReminders,
  isLoading,
}: {
  dueTodayReminders: any[];
  visibleReminders: any[];
  isLoading: boolean;
}) => {
  const navigation = useNavigation();
  const { width } = useWindowDimensions();

  const handlePressReminder = (item: any) => {
    if (!item?.leadId?._id) return;
    navigation.navigate("DashboardFollowUpLeads", {
      screen: "LeadsDetails",
      initial: true,
      params: {
        item: { _id: item.leadId._id },
        selectLeadType:
          item.leadId?.type === "calling_data" ? "calling_data" : "lead",
        from: "dashboardFollowUp",
      },
    });
  };

  const cards = visibleReminders.map((item: any) => {
    const status = item?.leadId?.status;
    const appearance = getLeadStatusAppearance(status);
    const tint = appearance?.color ?? "#475569";
    const title = item?.leadId?.clientName || item?.title || "Follow-up";
    const time = moment(item.reminderTime);
    return (
      <Pressable
        key={item._id}
        accessibilityRole={item?.leadId?._id ? "button" : undefined}
        disabled={!item?.leadId?._id}
        onPress={() => handlePressReminder(item)}
        style={({ pressed }) => [
          styles.reminder, { borderLeftColor: tint },
          visibleReminders.length > 1 && { width: Math.min(272, width - 80) },
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.cardHeading}>
          <View style={[styles.timeIcon, { backgroundColor: appearance?.backgroundColor ?? "#EEF2F7" }]}>
            <Feather name="clock" size={12} color={tint} />
          </View>
          <CustomText style={styles.name} numberOfLines={1}>{title}</CustomText>
          <CustomText style={styles.time}>
            {time.format("hh:mm A")} · {time.format("DD MMM")}
          </CustomText>
          {item?.leadId?._id && <Feather name="chevron-right" size={14} color="#64748B" />}
        </View>
        {(!!item?.leadId?.name || !!status) && (
          <View style={styles.metaRow}>
            {!!item?.leadId?.name && (
              <CustomText style={styles.project} numberOfLines={1}>{item.leadId.name}</CustomText>
            )}
            {!!status && (
              <View style={[styles.pill, { backgroundColor: appearance?.backgroundColor ?? "#EEF2F7" }]}>
                <Feather name={appearance?.icon ?? "tag"} size={10.5} color={tint} />
                <CustomText style={[styles.pillText, { color: tint }]} numberOfLines={1}>
                  {statusObj[status] || status}
                </CustomText>
              </View>
            )}
          </View>
        )}
      </Pressable>
    );
  });

  return (
    <View style={styles.expandedContent}>
      <View style={styles.expandedHeader}>
        <CustomText style={styles.expandedCaption}>Due today</CustomText>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => navigation.navigate("Reminders" as never)}
          style={styles.viewAll}
        >
          <CustomText style={styles.viewAllText}>View All</CustomText>
          <Feather name="chevron-right" size={13} color={color.mainTxtColor} />
        </Pressable>
      </View>
      {isLoading ? (
        <ActivityIndicator size="small" color={color.mainTxtColor} style={styles.loader} />
      ) : dueTodayReminders.length === 0 || visibleReminders.length === 0 ? (
        <CustomText style={styles.emptyText}>No follow-ups due today.</CustomText>
      ) : visibleReminders.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {cards}
        </ScrollView>
      ) : cards}
    </View>
  );
};

const FollowUpsCard = ({ onRefresh }: any) => {
  const [expanded, setExpanded] = useState(false);
  const { dueTodayReminders, visibleReminders, isLoading } = useTodayFollowUps(onRefresh);

  return (
    <View style={styles.cardWrapper}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.headerRow}
      >
        <CustomText style={styles.titleText} numberOfLines={1}>
          {isLoading
            ? "Today's Follow-ups"
            : `Today's Follow-ups (${dueTodayReminders.length})`}
        </CustomText>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={color.mainTxtColor}
        />
      </Pressable>
      {expanded && (
        <FollowUpsContent
          dueTodayReminders={dueTodayReminders}
          visibleReminders={visibleReminders}
          isLoading={isLoading}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cardWrapper: {
    marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 12,
    borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", ...shadowPrimaryColor,
  },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  titleText: { fontSize: 14, fontWeight: "700", color: color.mainTxtColor, flex: 1 },
  expandedContent: { gap: 8 },
  expandedHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  expandedCaption: { fontSize: 11.5, fontWeight: "600", color: "#64748B" },
  emptyText: { fontSize: 12.5, color: "#475569" },
  viewAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  viewAllText: { fontSize: 12, fontWeight: "700", color: color.mainTxtColor },
  loader: { marginVertical: 10 },
  carousel: { gap: 8 },
  reminder: { borderRadius: 10, borderWidth: 1, borderLeftWidth: 3, borderColor: "#E6EDF5", backgroundColor: "#F8FAFC", paddingHorizontal: 10, paddingVertical: 8, gap: 5 },
  pressed: { opacity: 0.72 },
  cardHeading: { flexDirection: "row", alignItems: "center", gap: 6 },
  timeIcon: { width: 22, height: 22, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  time: { fontWeight: "600", fontSize: 11, color: "#475569" },
  name: { flex: 1, fontSize: 13.5, fontWeight: "700", color: "#1E293B" },
  metaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 },
  project: { flexShrink: 1, fontSize: 11.5, color: "#475569" },
  pill: { maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  pillText: { flexShrink: 1, fontSize: 10.5, fontWeight: "600" },
});

export default FollowUpsCard;
