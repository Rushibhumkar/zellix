import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from "react-native";
import React, { useEffect, useMemo, useState } from "react";
import { Dropdown, MultiSelect } from "react-native-element-dropdown";
import { Feather } from "@expo/vector-icons";
import UpDownIcon from "../../assets/svg/UpDownIcon";
import { color } from "../../const/color";
import { useSelector } from "react-redux";
import { canViewEmployeeOption, employeeOptionLabel } from "../../utils/leadAssigneeOptions";
import { selectUser } from "../../redux/userSlice";
import CustomText from "../CustomText/CustomText";
import { myConsole } from "../../hooks/useConsole";
// import { teamUsers } from '../../utils/teamUsers';

//
const teamUsers = (teams = [], users = []) => {
  return users
    .filter((user) => {
      let InTeam = false;
      teams.forEach((team) => {
        if (team.srManager?._id === user._id) {
          InTeam = true;
          return true;
        } else if (team.manager?._id === user._id) {
          InTeam = true;
          return true;
        } else if (team?.assistantManager?._id === user?._id) {
          InTeam = true;
          return true;
        } else if (team.teamLead?._id === user._id) {
          InTeam = true;
          return true;
        } else if (team.agents && team.agents.length > 0) {
          team.agents.forEach((agent) => {
            if (agent._id === user._id) {
              InTeam = true;
              return true;
            }
          });
        }
      });

      if (InTeam) {
        return true;
      }
      return false;
    })
    .map((user) => ({
      ...user,
      name: `${user?.name || ""} ${user?.lastName || ""}`.trim(),
    }));
};
//

interface TDropdownRNE {
  arrOfObj?: Record<string, any>[];
  searchPlaceholder?: string;
  searchQuery?: (keyword: string, label: string) => boolean;
  getOptionAppearance?: (value: string) => { icon: React.ReactElement; color: string } | undefined;
  popupMaxHeight?: number;
  keepSearchAboveKeyboard?: boolean;
  keyValueShowInBox?: string;
  keyValueGetOnSelect?: string;
  placeholder?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
  dropdownStyle?: StyleProp<ViewStyle>;
  keyName?:
    | "agent"
    | "sr_manager"
    | "manager"
    | "team_lead"
    | "assistant_manager";
  label?: string;
  onChange: (a: {}) => void;
  isMultiSelect?: boolean;
  dropdownPosition?: "auto" | "top" | "bottom";
  initialValue: string | [string];
  labelTextStyle?: StyleProp<TextStyle>;
  isAdvanceSearch?: boolean;
  isSearch?: boolean;
  mode?: "auto" | "modal" | "default";
  maxHeight?: number;
  onEndReached?: any;
  onEndReachedThreshold?: any;
  ListFooterComponent?: any;
  refreshControl?: any;
  onChangeText?: any;
  isLoading?: boolean;
  dpWidth?: number;
  onSelect?: (a: any) => void;
  isCountryPicker?: boolean;
  disabled?: boolean;
  disabledItems?: string[];
  excludedItems?: string[];
  showSelectedMembers?: boolean;
  showSelectionStatus?: boolean;
  serverSearch?: boolean;
  onBlur?: () => void;
  placeholderStyle?: StyleProp<TextStyle>;
  selectedStyle?: StyleProp<ViewStyle>;
  selectedTextStyle?: StyleProp<TextStyle>;
}

const DropdownRNE = ({
  arrOfObj,
  keyValueShowInBox = "name",
  keyValueGetOnSelect = "_id",
  placeholder,
  searchPlaceholder = "Search...",
  searchQuery,
  getOptionAppearance,
  popupMaxHeight,
  keepSearchAboveKeyboard = false,
  error,
  containerStyle,
  label,
  keyName,
  onChange,
  isMultiSelect,
  dropdownPosition,
  initialValue,
  labelTextStyle,
  isAdvanceSearch = false,
  isSearch = false,
  mode = "auto",
  maxHeight = 220,
  onEndReached,
  onEndReachedThreshold,
  ListFooterComponent,
  refreshControl,
  onChangeText,
  isLoading = false,
  dpWidth,
  dropdownStyle,
  isCountryPicker,
  disabled = false,
  disabledItems = [],
  excludedItems = [],
  onSelect,
  showSelectedMembers = true,
  showSelectionStatus = false,
  serverSearch = false,
  onBlur,
  placeholderStyle,
  selectedStyle,
  selectedTextStyle,
}: TDropdownRNE) => {
  //
  const { height: windowHeight } = useWindowDimensions();
  const compactHeight = popupMaxHeight === undefined
    ? undefined
    : Math.min(popupMaxHeight, Math.floor(windowHeight * 0.45));
  const { allUsers, team, user } = useSelector(selectUser);
  const hasCrmAdminScope = user?.role === "sup_admin" || user?.role === "sub_admin";
  const [value, setValue] = useState(initialValue ?? null);
  const [selected, setSelected] = useState(initialValue ?? []);
  useEffect(() => {
    if (!!initialValue) {
      !isMultiSelect ? setValue(initialValue) : setSelected(initialValue);
    }
  }, [initialValue]);
  const data = useMemo(() => {
    if (!keyName) return [];

    const users = isAdvanceSearch && !hasCrmAdminScope ? teamUsers(team, allUsers) : allUsers;
    const options = (users || [])
      .filter((employee) => canViewEmployeeOption(employee, user?.role))
      .filter((employee) => (!isAdvanceSearch && keyName === "agent") ||
        employee.role?.toLowerCase() === keyName.toLowerCase())
      .map((employee) => ({ ...employee, optionLabel: employeeOptionLabel(employee) }));
    if (isAdvanceSearch) options.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    return options;
  }, [allUsers, team, keyName, isAdvanceSearch, hasCrmAdminScope, user?.role]);

  //
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState("");

  const renderItem = (item, selected) => {
    const isDisabled = (Boolean(item.disabledReason) || disabledItems.includes(item?.[keyValueGetOnSelect])) &&
      !(isMultiSelect && selected);
    const appearance = getOptionAppearance?.(item?.[keyValueGetOnSelect]);
    return (
      <View style={styles.item} accessibilityState={{ disabled: isDisabled, selected: Boolean(selected) }}>
        {appearance && (
          <View style={[styles.optionIcon, isDisabled && { opacity: 0.5 }]}>
            {appearance.icon}
          </View>
        )}
        <View style={{ flex: 1 }}>
          <CustomText
            style={[
              styles.textItem,
              { color: isDisabled ? "#64748B" : appearance?.color ?? color.mainTxtColor },
            ]}
          >
            {item.displayLabel}
          </CustomText>
          {!!item.disabledReason && <CustomText style={{ fontSize: 11, color: "#64748B" }}>
            {item.disabledReason}
          </CustomText>}
        </View>
        {Boolean(selected) && (
          <View style={styles.selectionStatus}>
            <Feather name="check" size={16} color={color.mainTxtColor} />
            {showSelectionStatus && <CustomText style={styles.selectionStatusText}>Selected</CustomText>}
          </View>
        )}
      </View>
    );
  };

  const sourceData = arrOfObj?.length ? arrOfObj : data;

  const validData = sourceData?.filter(
    (item) =>
      typeof item?.[keyValueShowInBox] === "string" &&
      !excludedItems.includes(item?.[keyValueGetOnSelect]),
  ).map((item) => ({
    ...item,
    displayLabel: item.optionLabel || item[isMultiSelect ? "name" : keyValueShowInBox],
    searchLabel: item.searchLabel || item.optionLabel || item[keyValueShowInBox],
  }));
  const selectedAppearance = typeof value === "string" && value
    ? getOptionAppearance?.(value)
    : undefined;

  return (
    <View style={[containerStyle]}>
      {label && (
        <CustomText style={[styles.label, labelTextStyle]}>
          {label ?? "label"}
        </CustomText>
      )}
      {!isMultiSelect ? (
        <Dropdown
          mode={mode}
          search={isSearch}
          searchQuery={searchQuery}
          accessibilityLabel={getOptionAppearance ? (label ?? placeholder) : undefined}
          style={[styles.dropdown, dropdownStyle]}
          placeholderStyle={styles.placeholderStyle}
          selectedTextStyle={[
            styles.selectedTextStyle,
            selectedAppearance && { color: selectedAppearance.color, fontWeight: "600" },
          ]}
          searchPlaceholderTextColor={color.strokeColor}
          inputSearchStyle={[
            styles.inputSearchStyle,
            { color: color.mainTxtColor },
          ]}
          iconStyle={styles.iconStyle}
          data={
            !searchQuery && !serverSearch && searchText.trim()
              ? validData?.filter((item) =>
                  item.searchLabel
                    .toLowerCase()
                    .includes(searchText.toLowerCase()),
                )
              : validData
          }
          maxHeight={compactHeight ?? maxHeight}
          keyboardAvoiding={keepSearchAboveKeyboard ? true : undefined}
          inverted={keepSearchAboveKeyboard ? false : undefined}
          labelField="displayLabel"
          valueField={keyValueGetOnSelect} //jis key ko set krna h
          placeholder={
            placeholder ? placeholder : label ? label : "placeholder"
          }
          searchPlaceholder={searchPlaceholder}
          value={value}
          onChange={(item) => {
            const isDisabled = disabledItems.includes(
              item?.[keyValueGetOnSelect],
            );
            if (isDisabled || item.disabledReason) return;

            setValue(item?.[keyValueGetOnSelect]);
            onChange && onChange(item?.[keyValueGetOnSelect]);
            if (onSelect) {
              const { displayLabel, searchLabel, ...originalOption } = item;
              onSelect(originalOption);
            }
          }}
          renderLeftIcon={selectedAppearance
            ? () => <View style={styles.optionIcon}>{selectedAppearance.icon}</View>
            : undefined}
          renderRightIcon={() => (
            <UpDownIcon
              color={color.mainTxtColor}
              transform={[{ rotate: !open ? "180deg" : "0deg" }]}
            />
          )}
          renderItem={renderItem}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            onBlur?.();
          }}
          dropdownPosition={keepSearchAboveKeyboard ? "auto" : dropdownPosition ?? "auto"}
          containerStyle={{
            borderRadius: 10,
            paddingVertical: 5,
            maxHeight: compactHeight ?? 300,
            ...(dpWidth && { width: dpWidth }),
          }}
          disable={disabled} // 👈 ADD
          pointerEvents={disabled ? "none" : "auto"} // 👈 ADD (important)
          activeColor={color.selectedBg}
          flatListProps={{
            ListEmptyComponent: (
              <View
                style={{
                  justifyContent: "center",
                  alignItems: "center",
                  flex: 1,
                  padding: 20,
                  minHeight: 100,
                }}
              >
                {!isLoading ? (
                  <CustomText
                    fontSize={18}
                    fontWeight="500"
                    color={color.mainTxtColor}
                  >
                    No Data Found
                  </CustomText>
                ) : (
                  <ActivityIndicator />
                )}
              </View>
            ),
            onEndReached: onEndReached,
            onEndReachedThreshold: onEndReachedThreshold,
            ListFooterComponent: ListFooterComponent,
            refreshControl: refreshControl,
          }}
          onChangeText={(text) => {
            if (!searchQuery) setSearchText(text);
            onChangeText && onChangeText(text);
          }}
        />
      ) : (
        <MultiSelect
          mode={mode}
          style={[styles.dropdown, dropdownStyle]}
          placeholderStyle={[styles.placeholderStyle, placeholderStyle]}
          selectedStyle={
            showSelectedMembers
              ? [{ borderRadius: 12 }, selectedStyle]
              : { display: "none" }
          }
          selectedTextStyle={selectedTextStyle}
          searchPlaceholderTextColor={color.strokeColor}
          inputSearchStyle={[
            styles.inputSearchStyle,
            { color: color.mainTxtColor },
          ]}
          iconStyle={styles.iconStyle}
          search={isSearch}
          searchQuery={searchQuery}
          data={
            !serverSearch && searchText.trim()
              ? validData?.filter((item) =>
                  item.searchLabel
                    .toLowerCase()
                    .includes(searchText.toLowerCase()),
                )
              : validData
          }
          maxHeight={compactHeight ?? maxHeight}
          keyboardAvoiding={keepSearchAboveKeyboard ? true : undefined}
          inverted={keepSearchAboveKeyboard ? false : undefined}
          labelField="displayLabel"
          searchField="searchLabel"
          valueField={keyValueGetOnSelect} //jis key ko set krna h
          placeholder={
            placeholder ? placeholder : label ? label : "placeholder"
          }
          searchPlaceholder={searchPlaceholder}
          value={selected}
          onChange={(item) => {
            const unavailable = new Set(validData
              .filter((option) => option.disabledReason)
              .map((option) => String(option[keyValueGetOnSelect])));
            const retained = new Set(Array.isArray(selected) ? selected.map(String) : []);
            const next = item.filter((id) => !unavailable.has(String(id)) || retained.has(String(id)));
            setSelected(next);
            onChange?.(next);
          }}
          renderRightIcon={() => (
            <UpDownIcon
              color={color.mainTxtColor}
              transform={[{ rotate: !open ? "180deg" : "0deg" }]}
            />
          )}
          renderSelectedItem={
            showSelectedMembers
              ? undefined
              : () => <View style={{ width: 0, height: 0 }} />
          }
          disable={disabled} // 👈 ADD
          pointerEvents={disabled ? "none" : "auto"} // 👈 ADD
          renderItem={renderItem}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            onBlur?.();
          }}
          dropdownPosition={dropdownPosition ?? "auto"}
          flatListProps={{
            ListEmptyComponent: (
              <View
                style={{
                  justifyContent: "center",
                  alignItems: "center",
                  flex: 1,
                  padding: 20,
                  minHeight: 100,
                }}
              >
                {!isLoading ? (
                  <CustomText
                    fontSize={16}
                    fontWeight="500"
                    color={color.mainTxtColor}
                  >
                    No Data Found
                  </CustomText>
                ) : (
                  <ActivityIndicator />
                )}
              </View>
            ),
            onEndReached: onEndReached,
            onEndReachedThreshold: onEndReachedThreshold,
            ListFooterComponent: ListFooterComponent,
            refreshControl: refreshControl,
          }}
          onChangeText={onChangeText}
          activeColor={color.selectedBg}
          containerStyle={{
            borderRadius: 10,
            paddingVertical: 5,
            maxHeight: compactHeight ?? 300,
          }}
        />
      )}
      {error && <CustomText style={styles.errorText}>{error}</CustomText>}
    </View>
  );
};

export default DropdownRNE;

const styles = StyleSheet.create({
  dropdown: {
    height: 40,
    borderWidth: 1.6,
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderColor: "#739fe141",
    // backgroundColor: color.red,
  },
  icon: {
    marginRight: 5,
  },
  optionIcon: { marginRight: 10 },
  item: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  textItem: {
    fontSize: 15,
    color: color.mainTxtColor,
  },
  selectionStatus: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
  },
  selectionStatusText: {
    marginLeft: 4,
    fontSize: 12,
    color: color.mainTxtColor,
  },
  placeholderStyle: {
    fontSize: 15,
    color: color.mainTxtColorFade,
  },
  selectedTextStyle: {
    fontSize: 15,
    color: color.mainTxtColor,
  },
  iconStyle: {
    width: 20,
    height: 20,
    color: color.mainTxtColor,
  },
  inputSearchStyle: {
    height: 40,
    fontSize: 16,
    borderRadius: 12,
    borderColor: color.mainTxtColor,
  },
  errorText: {
    color: "red",
    marginTop: 4,
    marginLeft: 2,
    fontSize: 12,
  },
  label: {
    color: color.mainTxtColor,
    marginBottom: 6,
    fontSize: 16,
    fontWeight: "500",
  },
});
