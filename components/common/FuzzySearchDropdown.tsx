import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, FlatList, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { createFuzzySearch } from "../../utils/fuzzySearch";

type Option<T> = { _id: string; name: string; original: T };
type Props<T> = {
  data: T[];
  value?: string;
  getLabel: (item: T) => string;
  getValue: (item: T) => string;
  getSearchTerms?: (item: T) => readonly (string | undefined)[];
  onChange: (item: T) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  disabledValues?: string[];
  virtualized?: boolean;
  reservedHeight?: number;
  placeholder: string;
  searchPlaceholder: string;
  clearSearchLabel?: string;
  emptyMessage?: string;
  label?: string;
  error?: string;
  dropdownStyle?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  getOptionAppearance?: (value: string) => { icon: React.ReactElement; color: string } | undefined;
};

// A single inline dropdown implementation for both statuses and attendance locations.
// Supports internal state or a controlled open state for the attendance sheet.
export default function FuzzySearchDropdown<T>({ data, value, getLabel, getValue, getSearchTerms, onChange,
  open: controlledOpen, onOpenChange, disabled = false, disabledValues = [], virtualized = true, reservedHeight = 330,
  placeholder, searchPlaceholder, clearSearchLabel = "Clear search", emptyMessage = "No matching options.",
  label, error, dropdownStyle, containerStyle, getOptionAppearance }: Props<T>) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const changeOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [search, setSearch] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const { height } = useWindowDimensions();
  const expansion = useRef(new Animated.Value(0)).current;
  const listRef = useRef<FlatList<Option<T>>>(null);
  const scrollRef = useRef<ScrollView>(null);
  const resetListScroll = () => {
    if (virtualized) listRef.current?.scrollToOffset({ offset: 0, animated: false });
    else scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const options = useMemo(() => data.map(item => ({ _id: getValue(item), name: getLabel(item), original: item }))
    .filter(item => typeof item.name === "string" && !!item.name.trim()), [data, getValue, getLabel]);
  const searchOptions = useMemo(() => createFuzzySearch(options, item => [item.name, ...(getSearchTerms?.(item.original) || [])]), [options, getSearchTerms]);
  const matches = useMemo(() => searchOptions(search), [searchOptions, search]);
  const selected = options.find(item => item._id === value);
  const listHeight = Math.min(Math.max(1, matches.length) * 56, Math.max(48, Math.min(240, height - keyboardHeight - reservedHeight - 56)));
  const expandedHeight = open ? listHeight + 56 : 0;
  useEffect(() => {
    const animation = Animated.timing(expansion, { toValue: expandedHeight, duration: 220, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [expansion, expandedHeight]);
  useEffect(() => { if (!open) setSearch(""); }, [open]);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", event => setKeyboardHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  useEffect(() => {
    setSearch("");
    if (controlledOpen === undefined) setInternalOpen(false);
  }, [value]);
  const selectedAppearance = selected ? getOptionAppearance?.(selected._id) : undefined;
  const toggle = () => {
    if (disabled) return;
    if (open) Keyboard.dismiss();
    changeOpen(!open);
  };
  const renderOption = (item: Option<T>) => {
    const itemDisabled = disabled || disabledValues.includes(item._id);
    const appearance = getOptionAppearance?.(item._id);
    return <Pressable key={item._id} accessibilityRole="button" accessibilityLabel={item.name}
      accessibilityState={{ selected: item._id === value, disabled: itemDisabled }} disabled={itemDisabled}
      style={[styles.option, item._id === value && styles.selected]}
      onPress={() => {
        if (itemDisabled || !open) return;
        onChange(item.original); setSearch(""); changeOpen(false); Keyboard.dismiss();
      }}>
      {appearance && <View style={[styles.optionIcon, itemDisabled && { opacity: 0.5 }]}>{appearance.icon}</View>}
      <Text style={[styles.optionText, { color: itemDisabled ? "#94A3B8" : appearance?.color || "#1E293B" }]}>{item.name}</Text>
      {item._id === value && <Feather name="check" size={18} color="#2E67BE" />}
    </Pressable>;
  };
  return <View style={[styles.wrapper, containerStyle]}>
    {!!label && <Text style={styles.label}>{label}</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel={placeholder}
      accessibilityState={{ expanded: open, disabled }} disabled={disabled} onPress={toggle}
      style={[styles.trigger, open && styles.focused, disabled && { opacity: 0.6 }, dropdownStyle]}>
      {selectedAppearance && <View style={styles.optionIcon}>{selectedAppearance.icon}</View>}
      <Text numberOfLines={2} style={[styles.selection, !selected && styles.placeholder, selectedAppearance && { color: selectedAppearance.color }]}>
        {selected?.name || placeholder}
      </Text>
      <Feather name={open ? "chevron-up" : "chevron-down"} size={18} color="#475569" />
    </Pressable>
    <Animated.View style={{ height: expansion, overflow: "hidden" }} pointerEvents={open ? "auto" : "none"}
      accessibilityElementsHidden={!open} importantForAccessibility={open ? "auto" : "no-hide-descendants"}>
      <View style={styles.menu}>
        <View style={styles.searchRow}>
          <Feather name="search" size={16} color="#64748B" />
          <TextInput accessibilityLabel={searchPlaceholder} placeholder={searchPlaceholder}
            placeholderTextColor="#64748B" autoCorrect={false} autoCapitalize="none" editable={open && !disabled} maxLength={100}
            value={search} onChangeText={text => { setSearch(text); resetListScroll(); }} style={styles.search} />
          {!!search && <Pressable accessibilityRole="button" accessibilityLabel={clearSearchLabel} disabled={disabled}
            onPress={() => { setSearch(""); resetListScroll(); }} style={styles.clear}><Feather name="x" size={16} color="#64748B" /></Pressable>}
        </View>
        {virtualized ? (
          <FlatList ref={listRef} style={{ flex: 1 }} data={matches} keyExtractor={item => item._id}
            keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" nestedScrollEnabled
            ListEmptyComponent={<Text style={styles.empty}>{emptyMessage}</Text>}
            renderItem={({ item }) => renderOption(item)} />
        ) : (
          <ScrollView ref={scrollRef} style={{ flex: 1 }} nestedScrollEnabled
            keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            {matches.length ? matches.map(renderOption) : <Text style={styles.empty}>{emptyMessage}</Text>}
          </ScrollView>
        )}
      </View>
    </Animated.View>
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>;
}
const styles = StyleSheet.create({
  wrapper: { marginVertical: 12 },
  label: { color: "#0F172A", fontSize: 16, fontWeight: "500", marginBottom: 6 },
  error: { color: "#B91C1C", fontSize: 12, marginTop: 4 },
  optionIcon: { alignItems: "center", justifyContent: "center", width: 28 },
  trigger: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, padding: 12, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 12, backgroundColor: "#F8FAFC" },
  focused: { borderColor: "#2E67BE" },
  selection: { flex: 1, color: "#0F172A", fontSize: 14, fontWeight: "600" },
  placeholder: { color: "#475569", fontWeight: "400" },
  menu: { flex: 1, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, marginTop: 4, backgroundColor: "#FFFFFF", overflow: "hidden" },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 12, borderBottomWidth: 1, borderBottomColor: "#E2E8F0" },
  search: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, color: "#0F172A", fontSize: 14 },
  clear: { minHeight: 44, width: 40, alignItems: "center", justifyContent: "center" },
  option: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, minHeight: 52, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  optionText: { flex: 1, color: "#1E293B", fontSize: 14, lineHeight: 20 },
  selected: { backgroundColor: "#EFF6FF" },
  empty: { color: "#64748B", padding: 14, fontSize: 13 },
});
