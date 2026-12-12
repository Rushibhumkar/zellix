import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { useDispatch } from "react-redux";
import DropdownRNE from "../../myComponents/DropdownRNE/DropdownRNE";
import { setBookingQueryKey } from "../../redux/userSlice";
import { axiosInstance } from "../../services/authApi/axiosInstance";
import { dubaiCalendarDay, dubaiMeetingDate } from "../../utils/dubaiCalendar";
import { ROLE_LABELS, ROLE_OPTIONS, UserRole } from "../../utils/roles";

const metrics = [
  { value: "bookings", label: "Bookings" },
  { value: "meetingsConducted", label: "Meetings conducted" },
  { value: "meetings", label: "Meetings" },
  { value: "creditedBookings", label: "Credited bookings" },
  { value: "allocatedRevenue", label: "Employee payout" },
];
const periods = [
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
  { value: "year", label: "This year" },
];
const roleOptions = [...ROLE_OPTIONS];
const PAGE_SIZE = 10;
const aed = new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED" });
const number = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

interface WidgetProps {
  userId: string;
  refreshing: boolean;
}

function QueryMessage({ pending, failed, retry, empty }: {
  pending: boolean; failed: boolean; retry: () => void; empty: string;
}) {
  if (pending) return <ActivityIndicator />;
  if (failed) return (
    <Pressable accessibilityRole="button" onPress={retry}>
      <Text style={styles.link}>Could not load data. Tap to retry.</Text>
    </Pressable>
  );
  return <Text style={styles.secondary}>{empty}</Text>;
}

function TopPerformers({ userId, refreshing, canViewBookings }: WidgetProps & { canViewBookings: boolean }) {
  const [metric, setMetric] = useState("bookings");
  const [period, setPeriod] = useState("30");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { navigate } = useNavigation<any>();
  const dispatch = useDispatch();
  const today = dubaiCalendarDay();
  const start = today.clone();
  if (period === "week") start.subtract(6, "days");
  else if (period === "30") start.subtract(29, "days");
  else if (period === "month") start.startOf("month");
  else if (period === "quarter") start.month(Math.floor(start.month() / 3) * 3).startOf("month");
  else if (period === "year") start.startOf("year");
  const startDate = start.format("YYYY-MM-DD");
  const endDate = today.format("YYYY-MM-DD");
  const performers = useQuery({
    queryKey: ["dashboardTeam", userId, "performers", startDate, endDate],
    queryFn: async ({ signal }) =>
      (await axiosInstance.get("/api/dashboard/performers", { params: { startDate, endDate }, signal })).data,
  });
  const { refetch } = performers;
  useEffect(() => { if (refreshing) void refetch(); }, [refreshing, refetch]);
  const rows = useMemo(() => {
    const items = Array.isArray(performers.data?.data) ? performers.data.data : [];
    return [...items].sort((a, b) => (b[metric] ?? 0) - (a[metric] ?? 0));
  }, [performers.data, metric]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Top performers</Text>
      <DropdownRNE arrOfObj={periods} keyValueShowInBox="label" keyValueGetOnSelect="value"
        label="Date range" initialValue={period} onChange={(value) => { setPeriod(String(value)); setLimit(PAGE_SIZE); }} />
      <DropdownRNE arrOfObj={metrics} keyValueShowInBox="label" keyValueGetOnSelect="value"
        label="Rank by" initialValue={metric} onChange={(value) => { setMetric(String(value)); setLimit(PAGE_SIZE); }} />
      {rows.length === 0 && (
        <QueryMessage pending={performers.isPending} failed={performers.isError}
          retry={() => void refetch()} empty="No performance data for this period." />
      )}
      {rows.slice(0, limit).map((row, index) => {
        const value = Number(row[metric] ?? 0);
        const opensBookings = canViewBookings && row.bookings > 0 && /^[a-f\d]{24}$/i.test(row._id);
        return (
          <View key={row._id} style={styles.row}>
            <View style={styles.grow}>
              <Text style={styles.name}>{index + 1}. {row.agentName || "Former employee"}</Text>
              <Text style={styles.secondary}>{ROLE_LABELS[row.agentRole as UserRole] || row.agentRole || "—"}</Text>
              {opensBookings && (
                <Pressable accessibilityRole="button" onPress={() => {
                  dispatch(setBookingQueryKey({ agent: row._id, startDate, endDate, status: "approved", businessStatus: "confirm_business" }));
                  navigate("BookingNavigator", { screen: "allBookings" });
                }}>
                  <Text style={styles.link}>View bookings</Text>
                </Pressable>
              )}
            </View>
            <Text style={styles.name}>{metric === "allocatedRevenue" ? aed.format(value) : number.format(value)}</Text>
          </View>
        );
      })}
      {rows.length > limit && (
        <Pressable accessibilityRole="button" onPress={() => setLimit((count) => count + PAGE_SIZE)}>
          <Text style={styles.link}>Show more</Text>
        </Pressable>
      )}
    </View>
  );
}

function InvitationAnalytics({ userId, refreshing }: WidgetProps) {
  const stats = useQuery({
    queryKey: ["dashboardTeam", userId, "invitationAnalytics"],
    queryFn: async ({ signal }) =>
      (await axiosInstance.get("/api/invitation/analytics", { signal })).data,
  });
  const { refetch } = stats;
  useEffect(() => { if (refreshing) void refetch(); }, [refreshing, refetch]);
  const values = Array.isArray(stats.data?.data) ? stats.data.data : [];
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Invitation analytics</Text>
      {stats.isPending || stats.isError ? (
        <QueryMessage pending={stats.isPending} failed={stats.isError} retry={() => void refetch()} empty="" />
      ) : ["Total", "Accepted", "Declined", "Pending"].map((status) => {
        const value = values.find((item: { status: string }) => item.status === status);
        return (
          <View key={status} style={styles.row}>
            <Text style={styles.secondary}>{status}</Text>
            <Text style={styles.name}>{value?.count ?? 0} · {number.format(value?.percentage ?? 0)}%</Text>
          </View>
        );
      })}
    </View>
  );
}

function InactiveUsers({ userId, refreshing }: WidgetProps) {
  const [role, setRole] = useState<string>(UserRole.agent);
  const [page, setPage] = useState(1);
  const users = useQuery({
    queryKey: ["dashboardTeam", userId, "inactiveUsers", role, page],
    queryFn: async ({ signal }) =>
      (await axiosInstance.get("/api/booking/reportOfInActiveEmployee", { params: { role, page, limit: PAGE_SIZE }, signal })).data,
  });
  const { refetch } = users;
  useEffect(() => { if (refreshing) void refetch(); }, [refreshing, refetch]);
  const rows = Array.isArray(users.data?.data) ? users.data.data : [];
  const total = Number(users.data?.total ?? 0);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Inactive users</Text>
      <DropdownRNE arrOfObj={roleOptions} keyValueShowInBox="label" keyValueGetOnSelect="value"
        label="Role" initialValue={role} isSearch onChange={(value) => { setRole(String(value)); setPage(1); }} />
      {rows.length === 0 && (
        <QueryMessage pending={users.isPending} failed={users.isError}
          retry={() => void refetch()} empty="No inactive users for this role." />
      )}
      {rows.map((row: any, index: number) => {
        const last = row.lastConfirmedBookingDate ? new Date(row.lastConfirmedBookingDate) : null;
        return (
          <View key={row._id || row.email || index} style={styles.row}>
            <View style={styles.grow}>
              <Text style={styles.name}>{[row.name, row.lastName].filter(Boolean).join(" ") || "Unnamed user"}</Text>
              {!!row.email && <Text style={styles.secondary}>{row.email}</Text>}
              <Text style={styles.secondary}>
                Last booking: {last && Number.isFinite(last.getTime()) ? dubaiMeetingDate.format(last) : "Unavailable"}
              </Text>
            </View>
            <Text style={styles.name}>{aed.format(row.allocatedRevenue ?? row.revenue ?? 0)}</Text>
          </View>
        );
      })}
      {(page > 1 || total > PAGE_SIZE) && (
        <View style={styles.row}>
          <Pressable accessibilityRole="button" disabled={page === 1} onPress={() => setPage((value) => value - 1)}>
            <Text style={page === 1 ? styles.secondary : styles.link}>Previous</Text>
          </Pressable>
          <Text style={styles.secondary}>Page {page}</Text>
          <Pressable accessibilityRole="button" disabled={page * PAGE_SIZE >= total} onPress={() => setPage((value) => value + 1)}>
            <Text style={page * PAGE_SIZE >= total ? styles.secondary : styles.link}>Next</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export default function TeamDashboard({
  canViewPerformers, canViewInvitationAnalytics, canViewInactiveUsers, canViewBookings, ...props
}: WidgetProps & {
  canViewPerformers: boolean;
  canViewInvitationAnalytics: boolean;
  canViewInactiveUsers: boolean;
  canViewBookings: boolean;
}) {
  return (
    <View style={{ paddingHorizontal: 16, gap: 12 }}>
      {canViewPerformers && <TopPerformers {...props} canViewBookings={canViewBookings} />}
      {canViewInvitationAnalytics && <InvitationAnalytics {...props} />}
      {canViewInactiveUsers && <InactiveUsers {...props} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, gap: 12, backgroundColor: "#FFFFFF" },
  title: { color: "#0F172A", fontSize: 17, fontWeight: "600" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 10, borderTopWidth: 1, borderColor: "#E2E8F0", paddingTop: 10 },
  grow: { flex: 1, gap: 3 },
  name: { color: "#0F172A", fontWeight: "600" },
  secondary: { color: "#475569", fontSize: 13 },
  link: { color: "#2459A8", fontWeight: "600" },
});
