import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import moment from "moment";
import type { LeadClientRecord } from "../../utils/leadClientInformation";

function formatAnswer(value: unknown): string {
  if (value == null || value === "") return "Not provided";
  if (Array.isArray(value)) return value.length ? value.map(formatAnswer).join(", ") : "Not provided";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value).replace(/_/g, " ");
}

export default function LeadClientInformation({ records }: { records: LeadClientRecord[] }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <View style={styles.section}>
      <Text style={styles.title} accessibilityRole="header">Additional Client Information</Text>
      {records.map((record, index) => {
        const latest = index === 0;
        const expandable = record.questions.length > 0;
        const open = expandable && (expanded[record.key] ?? latest);
        const Header = expandable ? Pressable : View;
        const date = record.date && moment(record.date).isValid()
          ? moment(record.date).format("DD MMM YYYY · hh:mm A")
          : "Date not recorded";
        return (
          <View key={record.key} style={styles.record}>
            <Header
              style={styles.header}
              {...(expandable && {
                accessibilityRole: "button" as const,
                accessibilityState: { expanded: open },
                onPress: () => setExpanded((state) => ({
                  ...state,
                  [record.key]: !(state[record.key] ?? latest),
                })),
              })}
            >
              <View style={styles.meta}>
                <View style={styles.metaRow}>
                  <Text style={styles.project}>{record.project || "Project not recorded"}</Text>
                  {latest && record.date && <Text style={[styles.badge, styles.latest]}>Latest</Text>}
                </View>
                <View style={styles.metaRow}>
                  <Text style={styles.detail}>{date}</Text>
                  <Text style={[styles.badge, styles.source]}>{record.source || "Source not recorded"}</Text>
                </View>
                {record.unlinked && <Text style={styles.detail}>Unlinked response</Text>}
              </View>
              {expandable && <Feather name={open ? "chevron-up" : "chevron-down"} size={18} color="#64748B" />}
            </Header>
            {open && (
              <View style={styles.responses}>
                {record.questions.map((question, index) => (
                  <View key={`${question.key || "response"}-${index}`} style={styles.response}>
                    <Text style={styles.detail}>
                      <Text style={styles.questionPrefix}>Q. </Text>{question.label || question.key || "Response"}
                    </Text>
                    <Text style={styles.answer}>
                      <Text style={styles.answerPrefix}>A. </Text>{formatAnswer(question.answer)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  title: { color: "#2E67BE", fontSize: 20, fontWeight: "700" },
  record: { borderColor: "#E2E8F0", borderWidth: 1, borderRadius: 12, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  meta: { flex: 1, minWidth: 0, gap: 4 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  project: { flexShrink: 1, color: "#1E3A5F", fontSize: 15, fontWeight: "700" },
  badge: { flexShrink: 1, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, fontSize: 11, fontWeight: "700", overflow: "hidden" },
  latest: { color: "#2459A7", backgroundColor: "#EAF2FF" },
  source: { color: "#6B21A8", backgroundColor: "#F3E8FF" },
  detail: { color: "#475569", fontSize: 13 },
  responses: { borderTopWidth: 1, borderColor: "#E2E8F0", paddingHorizontal: 12 },
  response: { paddingVertical: 9, gap: 3 },
  questionPrefix: { color: "#2E67BE", fontWeight: "700" },
  answerPrefix: { color: "#15803D", fontWeight: "700" },
  answer: { color: "#1E293B", fontSize: 14, fontWeight: "500" },
});
