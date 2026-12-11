import { Feather } from "@expo/vector-icons";
import { canManageAttendancePermissions } from "../../utils/attendancePermissions";
import HRMFilters, { HRMFilterValues, hrmFilterCount } from "../../myComponentsHRM/SearchBox/HRMFilters";
import React, { useCallback, useRef, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import ContainerHRM from "../../myComponentsHRM/ContainerHRM/ContainerHRM";
import CheckInOut from "../DashboardHRM/CheckInOut";
import CardHRM from "../../myComponentsHRM/CardHRM/CardHRM";
import RowAttendance from "../../myComponentsHRM/Row/RowAttendance";
import RowSingleUserAtt from "../../myComponentsHRM/Row/RowSingleUserAtt";
import NoDataFound from "../../myComponents/NoDataFound/NoDataFound";
import CircularBarChart from "../../myComponentsHRM/CircularBarChart/CircularBarChart";
import ListingSearch from "../../myComponentsHRM/SearchBox/ListingSearch";
import { useHRMListingSearch } from "../../hooks/useHRMListingSearch";
import { useAttendanceListing } from "../../hooks/useAttendanceListing";
import { selectUser } from "../../redux/userSlice";
import { useGetUserPermission } from "../../services/rootApi/permissionApi";
import { approveAttendance } from "../../services/hrmApi/attendanceListApi";
import { checkPermission } from "../../utils/commonFunctions";
import { canViewAttendanceSummary } from "../../utils/attendanceSummary";
import {
  AttendanceTab,
  attendanceTabQueryKey,
  getAttendanceTabs,
} from "../../utils/attendanceTabs";
import { routeAttendance } from "../../utils/routesHRM";
import { queryKeyHRM } from "../../utils/queryKeys";
import { useAppToast } from "../../components/AppToast";
import { attendanceSettingsKey } from "./AttendanceAutoApproval";
import { canManageAttendanceAutoApproval } from "../../utils/attendanceAutoApproval";

const AllAttendance = () => {
  const { user } = useSelector(selectUser);
  const { data: permission = {} } = useGetUserPermission(user?._id);
  const isAgent = user?.role === "agent";
  const canPunch = Boolean(user?._id && user?.role) &&
    !["sup_admin", "sub_admin", "office_admin"].includes(user.role);
  const showAttendanceSummary = canViewAttendanceSummary(
    permission,
    user?.role,
  );
  const tabs = getAttendanceTabs(user?.role);
  const [selectedTab, setSelectedTab] = useState<AttendanceTab>("all");
  const activeTab = tabs.some((tab) => tab.key === selectedTab)
    ? selectedTab
    : "all";
  const navigation = useNavigation<any>();
  const { navigate } = navigation;
  const route = useRoute<any>();
  const fromDashboard = route.params?.entrySource === "crm-dashboard-shortcut";
  const returnToDashboard = useCallback(() => {
    const root = navigation.getParent()?.getParent();
    if (root?.canGoBack()) root.goBack();
    else navigate("Dashboard", { screen: "dashboard" });
  }, [navigation, navigate]);
  useFocusEffect(useCallback(() => {
    if (!fromDashboard) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      returnToDashboard();
      return true;
    });
    return () => subscription.remove();
  }, [fromDashboard, returnToDashboard]));
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<HRMFilterValues>({});
  const filterValues = useMemo(
    () => ({ ...filters, view: activeTab === "all" ? "" : activeTab }),
    [filters, activeTab],
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const toast = useAppToast();
  const [searchSubmit, setSearchSubmit] = useState({
    search: "",
    startDate: "",
    endDate: "",
  });
  const [refreshing, setRefreshing] = useState(false);
  const [punchLoadFailed, setPunchLoadFailed] = useState(false);
  const [punchRetryVersion, setPunchRetryVersion] = useState(0);
  const approvalLock = useRef(false);
  const updateSearch = useCallback(
    (search: string) =>
      setSearchSubmit((prev) =>
        prev.search === search ? prev : { ...prev, search },
      ),
    [],
  );
  const search = useHRMListingSearch(updateSearch);
  const {
    data,
    totalCount,
    isLoading,
    isError,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch,
  } = useAttendanceListing({
    ...searchSubmit,
    ...filters,
    tab: activeTab,
    accountId: user?._id,
    role: user?.role,
    userId: isAgent ? user?._id : "",
  });
  const approval = useMutation({
    mutationFn: approveAttendance,
    onSuccess: () => {
      for (const tab of ["all", "issues", "unapproved"] as AttendanceTab[])
        void queryClient.invalidateQueries({
          queryKey: [attendanceTabQueryKey(tab)],
        });
      void queryClient.invalidateQueries({
        queryKey: [queryKeyHRM.getAttendanceChart],
      });
      void queryClient.invalidateQueries({
        queryKey: ["getSingleUserAttList"],
      });
      toast.success("Attendance approved");
    },
    onError: (error: any) => {
      const message = error?.response?.data;
      toast.error(
        typeof message === "string"
          ? message
          : message?.message || "Unable to approve attendance",
      );
    },
  });
  const canApprove =
    !isAgent &&
    checkPermission(permission, "HRMS", "attendanceApproval", user?.role);
  const confirmApprove = (id: string) => {
    if (!canApprove || approvalLock.current || approval.isPending) return;
    Alert.alert(
      "Approve attendance?",
      "This record will move to All Attendance.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: async () => {
            if (approvalLock.current) return;
            approvalLock.current = true;
            try {
              await approval.mutateAsync(id);
            } catch {
              /* Mutation displays the error. */
            } finally {
              approvalLock.current = false;
            }
          },
        },
      ],
    );
  };
  useFocusEffect(
    useCallback(() => {
      void queryClient.invalidateQueries({
        queryKey: [attendanceTabQueryKey(activeTab)],
      });
      if (showAttendanceSummary)
        void queryClient.invalidateQueries({
          queryKey: [queryKeyHRM.getAttendanceChart],
        });
      if (canManageAttendanceAutoApproval(user?.role))
        void queryClient.invalidateQueries({ queryKey: attendanceSettingsKey });
    }, [queryClient, activeTab, showAttendanceSummary, user?.role]),
  );
  const onRefresh = async () => {
    setRefreshing(true);
    if (canPunch) setPunchRetryVersion((version) => version + 1);
    try {
      await refetch();
      if (canManageAttendanceAutoApproval(user?.role))
        await queryClient.invalidateQueries({
          queryKey: attendanceSettingsKey,
        });
      if (showAttendanceSummary)
        await queryClient.invalidateQueries({
          queryKey: [queryKeyHRM.getAttendanceChart],
        });
    } finally {
      setRefreshing(false);
    }
  };
  const openAttendance = (item: any) => {
    if (
      !checkPermission(permission, "Attendance", "sidebar", user?.role) &&
      !checkPermission(permission, "HRMS", "viewAttendanceDetails", user?.role) &&
      String(typeof item.user === "object" ? item.user?._id : item.user) !== String(user?._id)
    ) {
      toast.error("You are not authorized to view attendance details.");
      return;
    }
    navigate(
      activeTab === "all" && !isAgent
        ? routeAttendance.UserAttendanceList
        : routeAttendance.AttendanceDetail,
      { item },
    );
  };
  const showLoadError = isError || (canPunch && punchLoadFailed);

  return (
    <ContainerHRM
      headingTitle="Attendance"
      onPressBack={route.params?.from === "notifications" ? navigation.goBack : fromDashboard ? returnToDashboard : undefined}
      totalCount={totalCount}
      onPressFilter={() => setFiltersOpen(true)}
      filterCount={hrmFilterCount(filters) + Number(activeTab !== "all")}
      onPressSearch={search.toggleSearch}
      showSearch={search.showSearch}
      childStyle={{ flex: 1, height: undefined }}
    >
      <HRMFilters
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        kind="attendance"
        attendanceViews={tabs.map(({ key, label }) => [key === "all" ? "" : key, label])}
        values={filterValues}
        onApply={({ view, ...values }) => {
          setSelectedTab(tabs.find((tab) => tab.key === view)?.key ?? "all");
          setFilters(values);
          search.listRef.current?.scrollToOffset({ offset: 0, animated: false });
        }}
      />
      {search.showSearch && (
        <ListingSearch
          value={search.searchValue}
          onChangeText={search.setSearchValue}
          onClose={search.closeSearch}
        />
      )}
      <FlatList
        style={styles.list}
        key={activeTab}
        ref={search.listRef}
        data={data}
        keyExtractor={(item) => String(item._id)}
        ListHeaderComponent={
          <>
            <View style={styles.actionHeader}>
              {canPunch && (
                <CheckInOut key={user._id} showInitialLoader={!isLoading && !showLoadError}
                  onLoadError={setPunchLoadFailed} retryVersion={punchRetryVersion} />
              )}
              {showLoadError && (
                <View style={styles.errorCard} accessibilityLiveRegion="polite">
                  <View style={styles.errorCopy}>
                    <Text style={styles.errorTitle}>{isError ? "Attendance couldn’t load" : "Attendance actions couldn’t refresh"}</Text>
                    <Text style={styles.errorDescription}>Check your connection and try again.</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel="Retry loading attendance" disabled={isFetching}
                    style={[styles.retry, isFetching && { opacity: 0.6 }]} onPress={() => {
                      if (canPunch && punchLoadFailed) setPunchRetryVersion((version) => version + 1);
                      if (isError) void refetch();
                    }}>
                    {isFetching ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.approveText}>Retry</Text>}
                  </Pressable>
                </View>
              )}
            </View>
            {canManageAttendancePermissions(user?.role) && <Pressable accessibilityRole="button" onPress={() => navigate(routeAttendance.AttendancePermissions)} style={{ margin: 12, padding: 12, borderWidth: 1, borderColor: "#DCE6F3", borderRadius: 12, flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: "#F8FAFC" }}><Feather name="shield" size={19} color="#2E67BE" /><Text style={{ color: "#2E67BE", fontWeight: "600" }}>Attendance Permissions</Text></Pressable>}
            {showAttendanceSummary && (
              <>
                <CircularBarChart type="attendanceChart" />
                <CardHRM />
              </>
            )}
            <Text style={styles.listTitle}>
              {tabs.find((tab) => tab.key === activeTab)?.label}
            </Text>
          </>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            {isAgent ? (
              <RowSingleUserAtt
                item={item}
                onPress={() => openAttendance(item)}
              />
            ) : (
              <RowAttendance
                item={item}
                onPress={() => openAttendance(item)}
                action={
                  activeTab === "unapproved" && canApprove ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Approve attendance for ${item.name || "employee"}`}
                      hitSlop={4}
                      disabled={approval.isPending}
                      onPress={() => confirmApprove(item._id)}
                      style={[
                        styles.approveButton,
                        approval.isPending && { opacity: 0.5 },
                      ]}
                    >
                      <Text style={styles.approveText}>
                        {approval.isPending && approval.variables === item._id
                          ? "Approving…"
                          : "Approve"}
                      </Text>
                    </Pressable>
                  ) : undefined
                }
              />
            )}
          </View>
        )}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color="#2E67BE" size="large" accessibilityLabel="Loading attendance" style={{ marginVertical: 24 }} />
          ) : showLoadError ? null : (
            <NoDataFound height={200} width={200} />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator color="#2E67BE" style={{ marginVertical: 12 }} />
          ) : undefined
        }
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReached={() => {
          if (hasNextPage && !isFetching && !isFetchingNextPage)
            void fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </ContainerHRM>
  );
};
export default AllAttendance;

const styles = StyleSheet.create({
  list: { flex: 1 },
  actionHeader: { marginHorizontal: -12 },
  listContent: { paddingBottom: 160, paddingHorizontal: 12, paddingTop: 12 },
  listTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1D2939",
    marginTop: 8,
    marginBottom: 12,
  },
  row: { marginBottom: 10 },
  approveButton: {
    paddingHorizontal: 14,
    minWidth: 90,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2E67BE",
    borderRadius: 8,
  },
  approveText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  errorCard: {
    flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 12,
    marginVertical: 8, padding: 12, borderRadius: 12, borderWidth: 1,
    borderColor: "#FECACA", backgroundColor: "#FFF5F5",
  },
  errorCopy: { flex: 1, minWidth: 0, gap: 3 },
  errorTitle: { color: "#991B1B", fontSize: 14, fontWeight: "700" },
  errorDescription: { color: "#475569", fontSize: 12 },
  retry: { minHeight: 44, minWidth: 68, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#2E67BE", borderRadius: 8 },
});
