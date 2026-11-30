import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { color } from "../../const/color";
import { formatSeconds } from "../../utils/commonFunctions";

type CallReport = {
  userName?: string;
  userEmail?: string;
  totalCalls?: number;
  connectedCalls?: number;
  notConnectedCalls?: number;
  connectionRate?: number;
  positiveCalls?: number;
  negativeCalls?: number;
  inboundCalls?: number;
  outboundCalls?: number;
  fiveMinuteCallCount?: number;
  avgDuration?: number;
  totalDuration?: number;
};

type Props = {
  report: CallReport;
  bottomPadding: number;
  onOpenCallHistory: () => void;
};

const formatCount = (value = 0) => value.toLocaleString();

export default function AgentCallReport({
  report,
  bottomPadding,
  onOpenCallHistory,
}: Props) {
  const connectionRate = Math.max(0, Math.min(100, report.connectionRate ?? 0));
  const groups = [
    {
      title: "Call outcomes",
      metrics: [
        {
          label: "Positive",
          value: formatCount(report.positiveCalls),
          icon: "thumbs-up",
          tint: "#166534",
          background: "#DCFCE7",
        },
        {
          label: "Negative",
          value: formatCount(report.negativeCalls),
          icon: "thumbs-down",
          tint: "#B91C1C",
          background: "#FEE2E2",
        },
      ],
    },
    {
      title: "Call direction",
      metrics: [
        {
          label: "Inbound",
          value: formatCount(report.inboundCalls),
          icon: "phone-incoming",
          tint: color.primary800,
          background: color.primaryFade,
        },
        {
          label: "Outbound",
          value: formatCount(report.outboundCalls),
          icon: "phone-outgoing",
          tint: color.primary800,
          background: color.primaryFade,
        },
      ],
    },
    {
      title: "Call duration",
      metrics: [
        {
          label: "5+ min calls",
          value: formatCount(report.fiveMinuteCallCount),
          icon: "watch",
          tint: color.secondaryColor,
          background: color.secondaryFade,
        },
        {
          label: "Avg. duration",
          value: formatSeconds(report.avgDuration),
          icon: "clock",
          tint: color.secondaryColor,
          background: color.secondaryFade,
        },
        {
          label: "Total duration",
          value: formatSeconds(report.totalDuration),
          icon: "activity",
          tint: color.secondaryColor,
          background: color.secondaryFade,
        },
      ],
    },
  ] satisfies {
    title: string;
    metrics: {
      label: string;
      value: string;
      icon: React.ComponentProps<typeof Feather>["name"];
      tint: string;
      background: string;
    }[];
  }[];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: bottomPadding + 20 }]}
    >
      <LinearGradient colors={[color.primary800, color.primaryColor]} style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.identity}>
            <Text style={styles.heroName}>{report.userName || "Call summary"}</Text>
            {!!report.userEmail && <Text style={styles.heroEmail}>{report.userEmail}</Text>}
          </View>
          <View style={styles.heroIcon}>
            <Feather name="phone-call" size={20} color={color.white} />
          </View>
        </View>
        <Text style={styles.heroValue}>{formatCount(report.totalCalls)}</Text>
        <Text style={styles.heroEmail}>Total calls</Text>
        <Pressable
          accessibilityRole="button"
          onPress={onOpenCallHistory}
          style={({ pressed }) => [styles.historyButton, pressed && styles.pressed]}
        >
          <Text style={styles.historyText}>View call history</Text>
          <Feather name="arrow-right" size={16} color={color.white} />
        </Pressable>
      </LinearGradient>

      <View style={styles.card}>
        <View style={styles.cardHeading}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Call connection</Text>
          <Text style={styles.rate}>{connectionRate}%</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${connectionRate}%` }]} />
        </View>
        <View style={styles.connectionCounts}>
          <View style={styles.connectionCount}>
            <Text style={styles.metricValue}>{formatCount(report.connectedCalls)}</Text>
            <Text style={styles.metricLabel}>Connected</Text>
          </View>
          <View style={styles.connectionCount}>
            <Text style={styles.metricValue}>{formatCount(report.notConnectedCalls)}</Text>
            <Text style={styles.metricLabel}>Not connected</Text>
          </View>
        </View>
      </View>

      {groups.map(({ title, metrics }) => (
        <View style={styles.card} key={title}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
          <View style={styles.metricList}>
            {metrics.map(({ label, value, icon, tint, background }) => (
              <View style={styles.metricRow} key={label}>
                <View style={[styles.metricIcon, { backgroundColor: background }]}>
                  <Feather name={icon} size={16} color={tint} />
                </View>
                <Text style={styles.rowLabel}>{label}</Text>
                <Text style={styles.metricValue}>{value}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F8FC" },
  content: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  hero: { borderRadius: 20, padding: 18 },
  heroTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  identity: { flex: 1 },
  heroName: { color: color.white, fontSize: 18, fontWeight: "700" },
  heroEmail: { color: "#E3EDFC", fontSize: 13, marginTop: 3 },
  heroIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroValue: { color: color.white, fontSize: 38, fontWeight: "700", marginTop: 12 },
  historyButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    marginTop: 16,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  historyText: { color: color.white, fontSize: 13, fontWeight: "600" },
  pressed: { opacity: 0.7 },
  card: {
    backgroundColor: color.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: color.borderColor,
    padding: 15,
  },
  cardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  sectionTitle: { flexShrink: 1, color: color.darkBluTxtColor, fontSize: 16, fontWeight: "700" },
  rate: { color: color.primary800, fontSize: 18, fontWeight: "700" },
  track: { height: 8, borderRadius: 4, backgroundColor: color.primaryFade, marginVertical: 12, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4, backgroundColor: color.primaryColor },
  connectionCounts: { flexDirection: "row", gap: 12 },
  connectionCount: { flex: 1 },
  metricList: { marginTop: 10, gap: 8 },
  metricRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 36 },
  metricIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  metricLabel: { color: "#475569", fontSize: 13, marginTop: 3 },
  rowLabel: { flex: 1, color: "#475569", fontSize: 13 },
  metricValue: { color: color.darkBluTxtColor, fontSize: 16, fontWeight: "700" },
});
