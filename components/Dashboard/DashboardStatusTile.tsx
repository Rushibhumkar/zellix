import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { color } from "../../const/color";
import { getLeadStatusAppearance, type StatusIconName } from "../../utils/leadStatusAppearance";

export default function DashboardStatusTile({ label, icon, status, onPress }: {
  label: string;
  icon: string;
  status: string;
  onPress: () => void;
}) {
  const iconColor = getLeadStatusAppearance(status)?.color ?? color.mainTxtColor;
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} activeOpacity={0.75} onPress={onPress} style={styles.card}>
      <View style={styles.icon}>
        <Feather name={icon as StatusIconName} size={20} color={iconColor} />
      </View>
      <Text style={styles.label} numberOfLines={2}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 80,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    shadowColor: color.mainTxtColor,
    shadowOpacity: 0.15,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 3 },
    elevation: 9,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#E8EEF7",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  label: { fontSize: 10, fontWeight: "600", color: "#2F3A4A", textAlign: "center", lineHeight: 13 },
});
