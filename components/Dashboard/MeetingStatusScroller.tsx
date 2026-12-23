import DashboardStatusTile from "./DashboardStatusTile";
import React from "react";
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useDispatch } from "react-redux";
import { setMeetingQueryKey } from "../../redux/userSlice";

const meetingFilters = [
  { _id: "cancelled", name: "Cancelled", icon: "x-circle", type: "status" },
  { _id: "schedule", name: "Scheduled", icon: "calendar", type: "status" },
  { _id: "conducted", name: "Conducted", icon: "check-square", type: "status" },
  {
    _id: "reschedule",
    name: "Rescheduled",
    icon: "refresh-cw",
    type: "status",
  },
  // {
  //   _id: "createdAt",
  //   name: "Creation Time",
  //   icon: "plus-circle",
  //   type: "date",
  // },
  // { _id: "updatedAt", name: "Updation Time", icon: "edit", type: "date" },
  // { _id: "assignedAt", name: "Assign Time", icon: "user-plus", type: "date" },
];


const meetingTones: Record<string, string> = {
  cancelled: "deal_cancelled",
  schedule: "meeting_scheduled",
  conducted: "meeting_done",
  reschedule: "re_assigned",
};

const MeetingCard = ({
  item,
  onPress,
}: {
  item: (typeof meetingFilters)[0];
  onPress: () => void;
}) => (
  <DashboardStatusTile label={item.name} icon={item.icon} status={meetingTones[item._id] ?? item._id} onPress={onPress} />
);

const MeetingStatusScroller = () => {
  const { navigate } = useNavigation<any>();
  const dispatch = useDispatch();

  const handlePress = (item: (typeof meetingFilters)[0]) => {
    if (item.type === "status") {
      dispatch(setMeetingQueryKey({ status: item._id }));
    } else {
      dispatch(setMeetingQueryKey({ dateKey: item._id }));
    }
    navigate("MeetingsNavigator");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Meetings</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.row}>
          {meetingFilters.map((item) => (
            <MeetingCard
              key={item._id}
              item={item}
              onPress={() => handlePress(item)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default MeetingStatusScroller;

const styles = StyleSheet.create({
  container: {
    marginBottom: 4,
  },
  heading: {
    fontSize: 16,
    fontWeight: "700",
    color: "#2E67BE",
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
});
