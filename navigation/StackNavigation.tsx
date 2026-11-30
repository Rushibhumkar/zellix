import { pendingLeadClaimReminder, subscribeLeadClaimReminder, consumeLeadClaimReminder, leadClaimReminderDestination } from "../utils/leadClaimReminderNotification";
import {
  createNavigationContainerRef,
  NavigationContainer,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { consumeMeetingNotification, pendingMeetingNotification, subscribeMeetingNotification } from "../utils/meetingNotification";
import { Platform, StyleSheet } from "react-native";

/***** Auth ********/
import ChangePassword from "../screens/Auth/ChangePassword";
import ForgetPassword from "../screens/Auth/ForgetPassword";
import LoginScreen from "../screens/Auth/LoginScreen";
import Notification from "../screens/Auth/Notification";
import Setting from "../screens/Auth/Setting";

/*****Dashboard*************************/
import Dashboard from "../screens/Dashboard/Dashboard";

/*****Users ******************************/
import AddTeam from "../screens/Teams/AddTeam";
import TeamList from "../screens/Teams/TeamList";
import AddUsers from "../screens/Users/AddUsers";
import UserList from "../screens/Users/UserList";
import UsersManagement from "../screens/Users/UsersManagement";

/*****Bookings *****************************/
import AllBookings from "../screens/Bookings/AllBookings";
import ClientInformation from "../screens/Bookings/ClientInformation";
import DeveloperInformation from "../screens/Bookings/DeveloperInformation";

/*****Leads ********************************/
import AddLeads from "../screens/Leads/AddLeads";
import AllLeads from "../screens/Leads/AllLeads";
import LeadsDetails from "../screens/Leads/LeadsDetails";
import LeadsEdit from "../screens/Leads/LeadsEdit";
import SendLeadRSVPInvitation from "../screens/Leads/SendLeadRSVPInvitation";

/*****Meatings ******************************/
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import CRMGlassTabBar, { crmGlassTabHeight, hasCRMGlassTabs, hasAndroidNativeTabs } from "./CRMGlassTabBar";
import BookingIcon from "../assets/svg/Booking";
import BookingFocus from "../assets/svg/BookingFocus";
import DashboardIconFocus from "../assets/svg/Dashboard";
import DashboardIcon from "../assets/svg/DashboardIcon";
import LeadIcons from "../assets/svg/Lead";
import LeadFocus from "../assets/svg/LeadFocus";
import MeetingFocus from "../assets/svg/Meeting";
import MeetingIcon from "../assets/svg/MeetingIcon";
import UserFocus from "../assets/svg/UserFocus";
import UserIcon from "../assets/svg/UserIcon";
import { color } from "../const/color";
import { shadow1 } from "../const/globalStyle";
import Agents from "../screens/Bookings/Agents";
import BookingDetail from "../screens/Bookings/BookingDetail";
import AddMeeting from "../screens/Meetings/AddMeeting";
import AllMeetings from "../screens/Meetings/AllMeetings";
import MeetingDetails from "../screens/Meetings/MeetingDetails";
import NoInternet from "../screens/NoInternet/NoInternet";
import SplashScreen from "../screens/SplashScreen/SplashScreen";
import AdvanceSearch from "../screens/AdvanceSearch/AdvanceSearch";
import MeetingReschedule from "../screens/Meetings/MeetingReschedule";
import { getData, getDataJson } from "../hooks/useAsyncStorage";
import { useSelector, useStore } from "react-redux";
import { selectUser, setUserInfo } from "../redux/userSlice";
import { HRManagementStack, AllUsersHRMStack, AllLeaveStack, AttendanceStack } from "./HRManagementStack";
import SettingHRM from "../screensHRM/NotificationAndSetting/SettingHRM";
import NotificationHRM from "../screensHRM/NotificationAndSetting/NotificationHRM";
import UserDetailHRM from "../screensHRM/UsersHRM/UserDetailHRM";
import LeadPool from "../screens/Leads/LeadPool";
import ProjectList from "../screens/Project/ProjectList";
import ProjectDetail from "../screens/Project/ProjectDetail";
import ProjectForm from "../screens/Project/ProjectForm";
import IncentiveList from "../screens/Incentive/IncentiveList";
import ExpenseList from "../screens/Expense/ExpenseList";
import InvoiceList from "../screens/Invoice/InvoiceList";
import TeamIncentive from "../screens/Incentive/TeamIncentive";
import IncentiveDetail from "../screens/Incentive/IncentiveDetail";
import TeamIncentiveDetail from "../screens/Incentive/TeamIncentiveDetail";
import InvoiceDetail from "../screens/Invoice/InvoiceDetail";
import ExpenseDetail from "../screens/Expense/ExpenseDetail";
import ExpenseCategoryList from "../screens/Expense/ExpenseCategoryList";
import ExpenseCategoryDetail from "../screens/Expense/ExpenseCategoryDetail";
import ExpenseForm from "../screens/Expense/ExpenseForm";
import ReferralList from "../screens/Referrals/ReferralList";
import AddReferrals from "../screens/Referrals/AddReferrals";
import ReferralDetails from "../screens/Referrals/ReferralDetails";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import RSVPInvitationList from "../screens/RSVP/RSVPInvitationList";
import RSVPInvitationDetail from "../screens/RSVP/RSVPInvitationDetail";
import RSVPManagerList from "../screens/RSVP/RSVPManagerList";
import SendInvitation from "../screens/RSVP/SendInvitation";
import AddEvent from "../screens/RSVP/AddEvent";
import RSVPEventDetail from "../screens/RSVP/RSVPEventDetail";
import RSVPAgentsList from "../screens/RSVP/RSVPAgentsList";
import BulkSendInvitation from "../screens/RSVP/BulkSendInvitation";
import RsvpFocus from "../assets/svg/RsvpFocus";
import RsvpInfocus from "../assets/svg/RsvpInfocus";
import { navigationRef } from "./navigationRef";
import ProfileScreen from "../screens/Profile/ProfileScreen";
import Reminders from "../screens/Auth/Reminders";
import UnifiedSearch from "../screens/Search/UnifiedSearch";
import ReportsListing from "../screens/Reports/ReportsListing";
import ReportsFilter from "../screens/Reports/ReportsFilter";
import { Feather } from "@expo/vector-icons";
import ReportFocus from "../assets/svg/ReportFocus";
import ReportInfocus from "../assets/svg/ReportInfocus";
import { myConsole } from "../hooks/useConsole";
import CallListing from "../screens/Leads/CallListing";
import { useGetUserPermission } from "../services/rootApi/permissionApi";
import { checkPermission } from "../utils/commonFunctions";
import Leaderboard from "../screens/Leaderboard/Leaderboard";
import RSVPClientsList from "../screens/RSVP/RSVPClientsList";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
// const navigationRef = createNavigationContainerRef();

export const navigate = (name, params) => {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
  }
};

const BottomTabs = () => {
  const [claimReminder, setClaimReminder] = useState(pendingLeadClaimReminder);
  useEffect(() => subscribeLeadClaimReminder(() => setClaimReminder(pendingLeadClaimReminder())), []);
  const [pendingMeeting, setPendingMeeting] = useState(pendingMeetingNotification);
  useEffect(() => subscribeMeetingNotification(() => setPendingMeeting(pendingMeetingNotification())), []);
  const { user } = useSelector(selectUser);
  const reduxStore = useStore();

  useEffect(() => {
    if (user?._id) return;
    let cancelled = false;

    const hydrateStoredUser = async () => {
      const token = await getData("token");
      if (!token || token === "null" || token === "undefined") return;
      const storedUser = await getDataJson("userDetail");
      if (!storedUser?._id) return;

      // A logout/account switch or Dashboard hydration may finish while the
      // storage reads are pending. Never restore an old session over it.
      const currentToken = await getData("token");
      if (!cancelled && currentToken === token && !selectUser(reduxStore.getState())?.user?._id) {
        reduxStore.dispatch(setUserInfo(storedUser));
      }
    };

    hydrateStoredUser().catch(() => console.warn("Unable to restore stored user for tabs"));
    return () => { cancelled = true; };
  }, [user?._id, reduxStore]);

  const isAgent = user?.role === "agent";
  const insets = useSafeAreaInsets();
  const { data: permission = {}, isSuccess: permissionsReady } = useGetUserPermission(user?._id);

  useEffect(() => {
    if (!claimReminder || !user?._id || !permissionsReady) return;
    const destination = leadClaimReminderDestination(claimReminder, user._id);
    if (!destination || !checkPermission(permission, "Leads", "sidebar", user.role)) {
      consumeLeadClaimReminder(claimReminder.reminderId); setClaimReminder(null); return;
    }
    const open = () => {
      if (!navigationRef.isReady()) return;
      navigate("Dashboard", destination);
      consumeLeadClaimReminder(claimReminder.reminderId); setClaimReminder(null);
      clearInterval(timer);
    };
    const timer = setInterval(open, 100);
    return () => clearInterval(timer);
  }, [claimReminder, user?._id, user?.role, permissionsReady, permission]);

  const canViewMeetings = checkPermission(
    permission,
    "Meeting",
    "sidebar",
    user?.role,
  );
  const canViewRSVP = checkPermission(
    permission,
    "Event",
    "sidebar",
    user?.role,
  );
  useEffect(() => {
    if (!pendingMeeting || !user?._id || !canViewMeetings) return;
    const open = () => {
      if (!navigationRef.isReady()) return false;
      consumeMeetingNotification(pendingMeeting);
      navigate("Dashboard", { screen: "MeetingsNavigator", params: { screen: "MeetingDetails", params: { item: { _id: pendingMeeting } } } });
      setPendingMeeting(null);
      return true;
    };
    const timer = setInterval(() => { if (open()) clearInterval(timer); }, 100);
    return () => clearInterval(timer);
  }, [pendingMeeting, user?._id, canViewMeetings]);

  return (
    <Tab.Navigator
      tabBar={hasCRMGlassTabs ? (props) => <CRMGlassTabBar {...props} /> : undefined}
      screenOptions={{
        tabBarHideOnKeyboard: true,
        headerShown: false,
        tableBarShowLable: false,
        tabBarStyle: hasCRMGlassTabs ? { position: hasAndroidNativeTabs ? undefined : "absolute", height: crmGlassTabHeight(insets.bottom) } : {
          backgroundColor: color.white,
          position: "absolute",
          // bottom: Platform.OS === "ios" ? 20 : 10,
          bottom:
            Platform.OS === "ios" ? insets.bottom - 20 : insets.bottom + 5,
          left: 15,
          right: 15,
          borderRadius: 24,
          height: 68,
          borderWidth: 0.8,
          borderColor: color.saffronMango,
          ...shadow1,
        },
      }}
    >
      <Tab.Screen
        name="dashboard"
        component={Dashboard}
        options={{
          tabBarLabel: "",
          tableBarShowLable: false,
          tabBarLabelStyle: { marginLeft: 12 },
          headerShown: false,
          tabBarIcon: ({ focused }) =>
            focused ? (
              <DashboardIconFocus style={styles.iconPosition} />
            ) : (
              <DashboardIcon style={styles.iconPosition} />
            ),
        }}
      />

      {/* <Tab.Screen
        name="allLead"
        children={() => <LeadsNavigator tabType="calling_data" />} // ✅ Pass prop
        options={{
          tabBarLabel: "",
          headerShown: false,
          tabBarIcon: ({ focused }) =>
            focused ? (
              <CallingFocus style={styles.iconPosition} />
            ) : (
              <CallingInfocus style={styles.iconPosition} />
            ),
        }}
      /> */}

      <Tab.Screen
        name="allLead2"
        component={LeadsNavigator}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate("allLead2", {
              screen: "AllLeads",
            });
          },
        })}
        options={{
          tabBarLabel: "",
          headerShown: false,
          tabBarIcon: ({ focused }) =>
            focused ? (
              <LeadFocus style={styles.iconPosition} />
            ) : (
              <LeadIcons style={styles.iconPosition} />
            ),
        }}
      />

      {canViewMeetings && (
        <Tab.Screen
          name="MeetingsNavigator"
          component={MeetingsNavigator}
          options={{
            tabBarLabel: "",
            tableBarShowLable: false,
            tabBarLabelStyle: false,
            headerShown: false,
            tabBarIcon: ({ focused }) =>
              focused ? (
                <MeetingFocus style={styles.iconPosition} />
              ) : (
                <MeetingIcon style={styles.iconPosition} />
              ),
          }}
        />
      )}

      {canViewRSVP && (
        <Tab.Screen
          name="RSVPNavigator"
          component={RSVPNavigator}
          options={{
            tabBarLabel: "",
            tableBarShowLable: false,
            tabBarLabelStyle: false,
            headerShown: false,
            tabBarIcon: ({ focused }) =>
              focused ? (
                <RsvpFocus style={styles.iconPosition} />
              ) : (
                <RsvpInfocus style={styles.iconPosition} />
              ),
          }}
        />
      )}

      <Tab.Screen
        name="ReportsNavigator"
        component={ReportsNavigator}
        options={{
          tabBarLabel: "",
          tableBarShowLable: false,
          tabBarLabelStyle: false,
          headerShown: false,
          tabBarIcon: ({ focused }) =>
            focused ? (
              <ReportFocus style={styles.iconPosition} />
            ) : (
              <ReportInfocus style={styles.iconPosition} />
            ),
        }}
      />
    </Tab.Navigator>
  );
};

const MeetingsNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="AllMeetings"
        component={AllMeetings}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="AddMeeting"
        component={AddMeeting}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="MeetingDetails"
        component={MeetingDetails}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="DeveloperInformation2"
        component={DeveloperInformation}
        options={{
          headerShown: false,
        }}
      />
      {/* clientInformation */}
      <Stack.Screen
        name="clientInformationByMeet"
        component={ClientInformation}
        options={{
          headerShown: false,
        }}
      />
      {/* agentByMeet */}
      <Stack.Screen
        name="agentByMeet"
        component={Agents}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="meetingReschedule"
        component={MeetingReschedule}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
};

const LeadsNavigator = () => {
  const { user } = useSelector(selectUser);
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="allLead"
        component={AllLeads}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddLeads"
        component={AddLeads}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CallListing"
        component={CallListing}
        options={{
          headerShown: false,
        }}
      />
      {/* Leads child  */}

      <Stack.Screen
        name="LeadsDetails"
        component={LeadsDetails}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="LeadsEdit"
        component={LeadsEdit}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="SendLeadRSVPInvitation"
        component={SendLeadRSVPInvitation}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddMeetingFromLead"
        component={AddMeeting}
        options={{ headerShown: false }}
      />
      {["sup_admin", "sub_admin", "office_admin", "developer"].includes(user?.role) && <Stack.Screen
        name="LeadPool"
        component={LeadPool}
        options={{ headerShown: false }}
      />}
    </Stack.Navigator>
  );
};

const BookingNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="allBookings"
        component={AllBookings}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="DeveloperInformation"
        component={DeveloperInformation}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="clientInformation"
        component={ClientInformation}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Agents"
        component={Agents}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="BookingDetail"
        component={BookingDetail}
        options={{
          headerShown: false,
        }}
      />
      {/* <Stack.Screen
        name="AddBooking"
        component={AddBooking}
        options={{
          headerShown: false,
        }}
      /> */}
    </Stack.Navigator>
  );
};

const UsersNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="usersManagement"
        component={UsersManagement}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="users"
        component={UserList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="addUsers"
        component={AddUsers}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="teamList"
        component={TeamList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="addTeam"
        component={AddTeam}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

const RSVPNavigator = () => {
  return (
    <Stack.Navigator initialRouteName="RSVPManagerList">
      <Stack.Screen
        name="RSVPInvitationList"
        component={RSVPInvitationList}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="RSVPInvitationDetail"
        component={RSVPInvitationDetail}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="RSVPManagerList"
        component={RSVPManagerList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="SendInvitation"
        component={SendInvitation}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="BulkSendInvitation"
        component={BulkSendInvitation}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddEvent"
        component={AddEvent}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="RSVPEventDetail"
        component={RSVPEventDetail}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="RSVPAgentsList"
        component={RSVPAgentsList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="RSVPClientsList"
        component={RSVPClientsList}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};
//ReportsNavigator
const ReportsNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="ReportsListing"
        component={ReportsListing}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="ReportsFilter"
        component={ReportsFilter}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

//ProjectNavigator
const ProjectNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="ProjectList"
        component={ProjectList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ProjectDetail"
        component={ProjectDetail}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ProjectForm"
        component={ProjectForm}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

//IncentiveNavigator
const IncentiveNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="IncentiveList"
        component={IncentiveList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="IncentiveDetail"
        component={IncentiveDetail}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TeamIncentive"
        component={TeamIncentive}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TeamIncentiveDetail"
        component={TeamIncentiveDetail}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

//IncentiveNavigator
const ReferralNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="ReferralList"
        component={ReferralList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddReferrals"
        component={AddReferrals}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ReferralDetails"
        component={ReferralDetails}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};
//IncentiveNavigator
const ExpenseNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="ExpenseList"
        component={ExpenseList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ExpenseDetail"
        component={ExpenseDetail}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ExpenseForm"
        component={ExpenseForm}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ExpenseCategoryList"
        component={ExpenseCategoryList}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ExpenseCategoryDetail"
        component={ExpenseCategoryDetail}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};
//IncentiveNavigator
const InvoiceNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="InvoiceList"
        component={InvoiceList}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="InvoiceDetail"
        component={InvoiceDetail}
        options={{ headerShown: false }}
      />

      {/* <Stack.Screen
        name="ProjectDetail"
        component={ProjectDetail}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ProjectForm"
        component={ProjectForm}
        options={{ headerShown: false }}
      /> */}
    </Stack.Navigator>
  );
};

//
const StackNavigation = () => {
  const linking = {
    prefixes: ["zellix://"],
    config: {
      screens: {
        Dashboard: {
          screens: {
            allLead2: {
              screens: {
                CallListing: "calls",
              },
            },
          },
        },
      },
    },
  };
  return (
    <NavigationContainer ref={navigationRef} linking={linking}>
      <Stack.Navigator
        screenOptions={{
          contentStyle: { backgroundColor: "white" },
        }}
      >
        <Stack.Screen
          name="SplashScreen"
          component={SplashScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="ForgetPassword"
          component={ForgetPassword}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ChangePassword"
          component={ChangePassword}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="Dashboard"
          component={BottomTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen name="NotificationLeads" component={LeadsNavigator} options={{ headerShown: false }} />
        <Stack.Screen name="NotificationMeetings" component={MeetingsNavigator} options={{ headerShown: false }} />
        <Stack.Screen name="NotificationBookings" component={BookingNavigator} options={{ headerShown: false }} />
        <Stack.Screen name="NotificationUsers" component={AllUsersHRMStack} options={{ headerShown: false }} />
        <Stack.Screen name="NotificationLeave" component={AllLeaveStack} options={{ headerShown: false }} />
        <Stack.Screen name="NotificationAttendance" component={AttendanceStack} options={{ headerShown: false }} />
        <Stack.Screen
          name="Notification"
          component={Notification}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Reminders"
          component={Reminders}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="UnifiedSearch"
          component={UnifiedSearch}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Leaderboard"
          component={Leaderboard}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Setting"
          component={Setting}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="NoInternet"
          component={NoInternet}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AdvanceSearch"
          component={AdvanceSearch}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ProfileScreen"
          component={ProfileScreen}
          options={{ headerShown: false }}
        />
        {/* hr mng */}
        <Stack.Screen
          name="HRManagementStack"
          component={HRManagementStack}
          options={{ headerShown: false }}
        />
        <Tab.Screen
          name="SettingHRM"
          component={SettingHRM}
          options={{ headerShown: false }}
        />
        <Tab.Screen
          name="NotificationHRM"
          component={NotificationHRM}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="UserDetailHRMAgent"
          component={UserDetailHRM}
          options={{ headerShown: false }}
        />
        <Tab.Screen
          name="ProjectNavigator"
          component={ProjectNavigator}
          options={{ headerShown: false }}
        />
        <Tab.Screen
          name="BookingNavigator"
          component={BookingNavigator}
          options={{ headerShown: false }}
        />
        <Tab.Screen
          name="IncentiveNavigator"
          component={IncentiveNavigator}
          options={{ headerShown: false }}
        />
        <Tab.Screen
          name="ExpenseNavigator"
          component={ExpenseNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="UsersNavigator"
          component={UsersNavigator}
          options={{ headerShown: false }}
        />
        <Tab.Screen
          name="InvoiceNavigator"
          component={InvoiceNavigator}
          options={{ headerShown: false }}
        />
        <Tab.Screen
          name="ReferralNavigator"
          component={ReferralNavigator}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  bottomicons: {
    backgroundColor: "red",
  },
  tabBarStyle: {
    height: 60,
    position: "absolute",
    marginRight: 15,
    marginLeft: 15,
    borderWidth: 0.8,
    borderRadius: 50,
    borderTopWidth: 1,
    bottom: 0,
    backgroundColor: color.white,
    borderColor: color.saffronMango,
    ...shadow1,
  },
  BlurViewStyles: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 5,
    right: 5,
  },
  iconPosition: {
    position: "absolute",
    top: 10,
    width: 40,
    height: 40,
  },
});

export default StackNavigation;
