import { useQueryClient } from "@tanstack/react-query";
import { markAllNotificationsRead, type CRMNotification } from "../../services/rootApi/notificationApi";
import moment from "moment";
import React, { useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSelector } from "react-redux";
import Header from "../../components/Header";
import { MaterialIcons } from "@expo/vector-icons";
import { selectUser } from "../../redux/userSlice";
import { getNotificationSeenById } from "../../services/rootApi/userApi";
import { useGetNotificationInCRM } from "../../hooks/useGetQuerryHRM";
import LoadingCompo from "../../myComponentsHRM/LoadingCompo/LoadingCompo";
import NoDataFound from "../../myComponents/NoDataFound/NoDataFound";
import { notificationTarget, openNotificationTarget } from "../../utils/notificationNavigation";
import CustomText from "../../myComponents/CustomText/CustomText";
import { useGetUserPermission } from "../../services/rootApi/permissionApi";
import { checkPermission } from "../../utils/commonFunctions";
import { color } from "../../const/color";
import { shadowPrimaryColor } from "../../const/globalStyle";

const Notification = () => {
  const { user } = useSelector(selectUser);
  const navigation = useNavigation<any>();
  const openingLock = useRef(false);
  const queryClient = useQueryClient();
  const [markingAll, setMarkingAll] = useState(false);
  const markAllLock = useRef(false);
  const {
    data: notifiData,
    isLoading,
    isError,
    isFetching,
    unreadCount: serverUnreadCount,
    refetch,
    fetchNextPage,
    isFetchingNextPage,
    hasNextPage,
  } = useGetNotificationInCRM({ id: user?._id });

  const unreadCount = serverUnreadCount ?? (notifiData || []).filter(item => !item.seen).length;
  const [refreshing, setRefreshing] = useState(false);
  const onEndReach = () => {
    if (hasNextPage && !isFetching && notifiData?.length > 0) {
      fetchNextPage && fetchNextPage();
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try { await refetch(); } finally { setRefreshing(false); }
  };
  const readAll = async () => {
    if (!user?._id || markAllLock.current || openingLock.current || unreadCount === 0) return;
    markAllLock.current = true; setMarkingAll(true);
    try {
      await markAllNotificationsRead(user._id);
      queryClient.setQueryData(["getNotificationInCRM", user._id], (previous: any) => previous && ({ ...previous,
        pages: previous.pages.map((page: any) => ({ ...page, unreadCount: 0, data: page.data.map((item: any) => ({ ...item, seen: true })) })) }));
      void queryClient.invalidateQueries({ queryKey: ["getNotificationInCRM", user._id] });
    } catch (error: any) {
      Alert.alert("Could not mark notifications as read", error?.response?.data?.message || "Please check your connection and try again.");
    } finally { markAllLock.current = false; setMarkingAll(false); }
  };
  const groupNotificationsByDate = (notifications: CRMNotification[]): Record<string, CRMNotification[]> => {
    const today = moment().startOf("day");
    const yesterday = moment().subtract(1, "days").startOf("day");

    return notifications.reduce<Record<string, CRMNotification[]>>((acc, notification) => {
      const notificationDate = moment(notification?.time).startOf("day");
      let groupKey;

      if (notificationDate.isSame(today, "day")) {
        groupKey = "Today";
      } else if (notificationDate.isSame(yesterday, "day")) {
        groupKey = "Yesterday";
      } else {
        groupKey = notificationDate.format("MMMM DD, YYYY");
      }

      if (!acc[groupKey]) {
        acc[groupKey] = [];
      }

      acc[groupKey].push(notification);
      return acc;
    }, {});
  };

  const { data: permission = {} } = useGetUserPermission(user?._id);
  // myConsole('permisisons',permission);

  const groupedNotifications = groupNotificationsByDate(notifiData ?? []);
  const handleNotificationSeen = async (item: CRMNotification) => {
    if (openingLock.current || markAllLock.current || !user?._id) return;
    openingLock.current = true;
    try {
      if (!item.seen) {
        await getNotificationSeenById(user._id, item._id);
        void queryClient.invalidateQueries({ queryKey: ["getNotificationInCRM", user._id] });
      }
      const target = notificationTarget(item);
      if (!target) {
        Alert.alert("Notification", item.message || "No linked screen is available for this notification.");
        return;
      }
      const allowed = target.module === "LongCallReview"
        ? ["sup_admin", "sr_manager", "pnl"].includes(user.role)
        : checkPermission(permission, target.module, "sidebar", user.role);
      if (!allowed || (target.module === "Bookings" && target.detail && !checkPermission(permission, "Bookings", "viewDetails", user.role))) {
        Alert.alert("Access Denied", "You don't have access to this notification's details.");
        return;
      }
      openNotificationTarget(navigation, target);
    } catch (err) {
      Alert.alert("Could not open notification", "Please check your connection and try again.");
    } finally { openingLock.current = false; }
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      Lead: "#FF6B6B",
      LongCallReview: "#F59E0B",
      Meeting: "#4ECDC4",
      Booking: "#45B7D1",
      Default: "#95A5A6",
    };
    return colors[type] || colors.Default;
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, React.ComponentProps<typeof MaterialIcons>["name"]> = {
      Lead: "person",
      LongCallReview: "phone-in-talk",
      Meeting: "event",
      Booking: "book",
      Default: "notifications",
    };
    return icons[type] || icons.Default;
  };

  const NotificationList = ({ item, isDivider }: { item: CRMNotification; isDivider?: boolean }) => {
    const typeColor = getTypeColor(item?.type);

    return (
      <TouchableOpacity
        key={item?._id}
        onPress={() => handleNotificationSeen(item)}
        style={[
          styles.notificationCard,
          !item?.seen && styles.unseenNotification,
        ]}
      >
        <View style={[styles.iconContainer, { backgroundColor: typeColor }]}>
          <MaterialIcons
            name={getTypeIcon(item?.type)}
            size={24}
            color="#FFFFFF"
          />
          {!item?.seen && (
            <View style={styles.unseenDot}>
              <MaterialIcons
                name="fiber-manual-record"
                size={12}
                color="#FF4757"
              />
            </View>
          )}
        </View>

        <View style={styles.contentContainer}>
          <View style={styles.headerRow}>
            <View style={styles.typeContainer}>
              <CustomText style={styles.typeText}>{item?.type}</CustomText>
              {!item?.seen && (
                <View
                  style={[styles.statusDot, { backgroundColor: typeColor }]}
                />
              )}
            </View>
            <CustomText style={styles.timeText}>
              {moment(item?.time).format("HH:mm A")}
            </CustomText>
          </View>

          <CustomText style={styles.messageText}>{item?.message}</CustomText>
        </View>

        <MaterialIcons
          name="chevron-right"
          size={20}
          color={color.mainTxtColorFade}
          style={styles.chevron}
        />
      </TouchableOpacity>
    );
  };

  return (
    <>
      <Header title={"Notification"} />
      <View style={styles.container}>
        <View style={styles.notificationActions}>
          <Text style={styles.unreadLabel}>{unreadCount} unread</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Mark all as read"
            accessibilityState={{ disabled: markingAll || isLoading || isError || unreadCount === 0, busy: markingAll }}
            disabled={markingAll || isLoading || isError || unreadCount === 0} onPress={readAll}
            style={[styles.readAll, (markingAll || isLoading || isError || unreadCount === 0) && { opacity: 0.5 }]}>
            {markingAll ? <ActivityIndicator size="small" color="#2D67C6" /> : <MaterialIcons name="done-all" size={18} color="#2D67C6" />}
            <Text style={styles.readAllText}>{markingAll ? "Marking…" : "Mark all as read"}</Text>
          </Pressable>
        </View>
        <FlatList
          data={Object.entries(groupedNotifications)}
          ListHeaderComponent={isError ? <View accessibilityRole="alert" style={{ padding: 16 }}>
            <Text>Could not load notifications.</Text><Pressable accessibilityRole="button" onPress={onRefresh}><Text style={styles.readAllText}>Retry</Text></Pressable>
          </View> : undefined}
          keyExtractor={(item) => item[0]}
          renderItem={({ item }) => {
            const [section, data] = item;
            return (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeaderContainer}>
                  <CustomText style={styles.sectionHeader}>
                    {section}
                  </CustomText>
                  <View style={styles.sectionDivider} />
                </View>
                <View style={styles.notificationsList}>
                  {data.map((notification, index) => (
                    <NotificationList
                      key={notification?._id?.toString()}
                      item={notification}
                      isDivider={index === data?.length - 1}
                    />
                  ))}
                </View>
              </View>
            );
          }}
          showsVerticalScrollIndicator={false}
          onEndReached={onEndReach}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? <View style={styles.loadingContainer}><ActivityIndicator size="small" color="#2D67C6" /></View> : undefined
          }
          ListEmptyComponent={
            <>
              {isLoading && <LoadingCompo />}
              {!isLoading && !isError && notifiData?.length === 0 && (
                <View style={styles.emptyContainer}>
                  <NoDataFound height={200} width={200} />
                  <CustomText style={styles.emptyText}>
                    No notifications yet
                  </CustomText>
                </View>
              )}
            </>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#2D67C6"]}
              tintColor={"#2D67C6"}
            />
          }
          contentContainerStyle={styles.listContent}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  notificationActions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 8, gap: 12 },
  unreadLabel: { color: "#64748B", fontSize: 13 },
  readAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, paddingHorizontal: 8 },
  readAllText: { color: "#2D67C6", fontSize: 14, fontWeight: "600" },
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 24,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionHeaderContainer: {
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: "600",
    color: color.mainTxtColor,
    marginBottom: 8,
    textAlign: "left",
  },
  sectionDivider: {
    height: 2,
    backgroundColor: "#E2E8F0",
    borderRadius: 1,
  },
  notificationsList: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    ...shadowPrimaryColor,
  },
  notificationCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  unseenNotification: {
    backgroundColor: "#F7FAFC",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    position: "relative",
  },
  unseenDot: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#FFFFFF",
    borderRadius: 6,
    padding: 1,
  },
  contentContainer: {
    flex: 1,
    marginRight: 8,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  typeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  typeText: {
    color: color.mainTxtColor,
    fontSize: 16,
    fontWeight: "600",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  timeText: {
    color: color.strokeColor,
    fontSize: 12,
    fontWeight: "500",
  },
  messageText: {
    color: color.strokeColor,
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
  },
  chevron: {
    marginLeft: "auto",
  },
  loadingContainer: {
    paddingVertical: 20,
    alignItems: "center",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#718096",
    marginTop: 16,
    fontWeight: "500",
  },
});

export default Notification;
