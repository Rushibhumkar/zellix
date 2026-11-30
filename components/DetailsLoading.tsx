import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import CustomText from "../myComponents/CustomText/CustomText";

export default function DetailsLoading({ label }: { label: string }) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color="#2E67BE" />
      <CustomText color="#64748B">{label}…</CustomText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
});
