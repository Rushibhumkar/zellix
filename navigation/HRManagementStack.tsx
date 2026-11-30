import AttendancePermissionsScreen from "../screensHRM/AttendanceHRM/AttendancePermissionsScreen";
import HRMSAccessNotice from "../components/HRMSAccessNotice";
import { useNavigation } from "@react-navigation/native";
import CRMGlassTabBar, { hasCRMGlassTabs, crmGlassTabHeight } from "./CRMGlassTabBar";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { ActivityIndicator, Platform, View } from "react-native";
import DashboardIconFocus from "../assets/svg/Dashboard";
import DashboardIcon from "../assets/svg/DashboardIcon";

import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AllAttendance from "../screensHRM/AttendanceHRM/AllAttendance";
import AttendanceDetail from "../screensHRM/AttendanceHRM/AttendanceDetail";
import DashboardHRM from "../screensHRM/DashboardHRM/DashboardHRM";
import AllLeave from "../screensHRM/LeaveHRM/AllLeave";
import AllUSersHRM from "../screensHRM/UsersHRM/AllUSersHRM";
import LeaveUnActiveIcon from "../assets/svgHRM/LeaveUnActiveIcon";
import LeaveActiveIcon from "../assets/svgHRM/LeaveActiveIcon";
import UserDetailHRM from "../screensHRM/UsersHRM/UserDetailHRM";
import SendToUpdate from "../screensHRM/UsersHRM/SendToUpdate";
import AddUserHRM from "../screensHRM/UsersHRM/AddUserHRM";
import RolePermissionSetsHRM from "../screensHRM/UsersHRM/RolePermissionSetsHRM";
import LeaveDetail from "../screensHRM/LeaveHRM/LeaveDetail";
import LeaveApplication from "../screensHRM/LeaveHRM/LeaveApplication";
import PostIntProcess from "../screensHRM/Interview/PostIntProcess";
import CandidateDetails from "../screensHRM/Interview/CandidateDetails";
import InterviewMain from "../screensHRM/Interview/InterviewMain";
import ScheduleInterview from "../screensHRM/Interview/ScheduleInterview";
import { selectUser } from "../redux/userSlice";
import { useSelector } from "react-redux";
import { roleEnum } from "../utils/data";
import UserAttendanceList from "../screensHRM/AttendanceHRM/UserAttendanceList";
import InterviewActiveIcon from "../assets/svgHRM/InterviewActiveIcon";
import InterviewUnActiveIcon from "../assets/svgHRM/InterviewUnActiveIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import UsersBottomFocus from "../assets/svg/UsersBottomFocus";
import UsersBottomInFocus from "../assets/svg/UsersBottomInFocus";
import AttendanceBottomFocus from "../assets/svg/AttendanceBottomFocus";
import AttendanceBottomInfocus from "../assets/svg/AttendanceBottomInfocus";
import { useGetUserPermission } from "../services/rootApi/permissionApi";
import { checkPermission } from "../utils/commonFunctions";

////
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

//Main stack (HRManagementStack)
export const HRManagementStack = () => {
  const navigation = useNavigation();
  const { user } = useSelector(selectUser);
  const isAgent = user?.role === roleEnum.agent;
  const isRecruitmentRestricted =
    user?.role === roleEnum.agent || user?.role === roleEnum.team_lead;
  const { data: permission = {}, isLoading: permissionsLoading, isError: permissionsFailed, isFetching: permissionsFetching, refetch: retryPermissions } =
    useGetUserPermission(user?._id);
  const canViewDashboard = checkPermission(
    permission,
    "HrmsDashboard",
    "sidebar",
    user?.role,
  );
  const canViewUsers =
    !isAgent && checkPermission(permission, "Users", "sidebar", user?.role);
  const canViewAttendance = checkPermission(
    permission,
    "Attendance",
    "sidebar",
    user?.role,
  );
  const canViewLeaves = checkPermission(
    permission,
    "Leaves",
    "sidebar",
    user?.role,
  );
  const canViewInterview = !isRecruitmentRestricted && Boolean(user?._id) &&
    checkPermission(permission, "Recruitment", "sidebar", user?.role);
  const insets = useSafeAreaInsets();
  if (permissionsLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#2E67BE" />
      </View>
    );
  }

  const hasVisibleModule =
    canViewDashboard ||
    canViewUsers ||
    canViewAttendance ||
    canViewLeaves ||
    canViewInterview;
  if (!hasVisibleModule) {
    return (
      <HRMSAccessNotice
        loadFailed={permissionsFailed}
        retrying={permissionsFetching}
        onRetry={() => { void retryPermissions(); }}
        onBack={() => navigation.goBack()}
      />
    );
  }

  return (
    <Tab.Navigator
      tabBar={hasCRMGlassTabs ? props => <CRMGlassTabBar {...props} floating={false} /> : undefined}
      screenOptions={{
        tabBarHideOnKeyboard: true,
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: hasCRMGlassTabs ? { height: crmGlassTabHeight(insets.bottom) } : {
          height: 84 + insets.bottom / 2,
          paddingBottom: insets.bottom + 6,
          paddingTop: Platform.OS === "ios" ? 20 : 20,
        },
      }}
    >
      {canViewDashboard && (
        <Tab.Screen
          name="DashboardHRMStack"
          component={DashboardHRMStack}
          options={{
            tabBarIcon: ({ focused }) =>
              focused ? <DashboardIconFocus /> : <DashboardIcon />,
          }}
        />
      )}
      {canViewUsers && (
        <Tab.Screen
          name="AllUsersHRMStack"
          component={AllUsersHRMStack}
          options={{
            tabBarIcon: ({ focused }) =>
              focused ? <UsersBottomFocus /> : <UsersBottomInFocus />,
          }}
        />
      )}
      {canViewAttendance && (
        <Tab.Screen
          name="AttendanceStack"
          component={AttendanceStack}
          options={{
            tabBarIcon: ({ focused }) =>
              focused ? <AttendanceBottomFocus /> : <AttendanceBottomInfocus />,
          }}
        />
      )}
      {canViewLeaves && (
        <Tab.Screen
          name="AllLeaveStack"
          component={AllLeaveStack}
          options={{
            tabBarIcon: ({ focused }) =>
              focused ? <LeaveActiveIcon /> : <LeaveUnActiveIcon />,
          }}
        />
      )}
      {canViewInterview && (
        <Tab.Screen
          name="InterviewStack"
          component={InterviewStack}
          options={{
            tabBarIcon: ({ focused }) =>
              focused ? <InterviewActiveIcon /> : <InterviewUnActiveIcon />,
          }}
        />
      )}
    </Tab.Navigator>
  );
};

//DashboardHRMStack
const DashboardHRMStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="DashboardHRM"
        component={DashboardHRM}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
};
//AllUsersHRMStack
export const AllUsersHRMStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="AllUSersHRM"
        component={AllUSersHRM}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="AddUserHRM"
        component={AddUserHRM}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="RolePermissionSetsHRM"
        component={RolePermissionSetsHRM}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="SendToUpdate"
        component={SendToUpdate}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="UserDetailHRM"
        component={UserDetailHRM}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
};

//AttendanceNavigator
export const AttendanceStack = () => {
  return (
    <Stack.Navigator initialRouteName="AllAttendance">
      <Stack.Screen
        name="AllAttendance"
        component={AllAttendance}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen name="AttendancePermissions" component={AttendancePermissionsScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="AttendanceDetail"
        component={AttendanceDetail}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="UserAttendanceList"
        component={UserAttendanceList}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
};

//AllLeave
export const AllLeaveStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="AllLeave"
        component={AllLeave}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="LeaveDetail"
        component={LeaveDetail}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="LeaveApplication"
        component={LeaveApplication}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
};

//InterviewStack
const InterviewStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="InterviewMain"
        component={InterviewMain}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ScheduleInterview"
        component={ScheduleInterview}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="CandidateDetails"
        component={CandidateDetails}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="PostIntProcess"
        component={PostIntProcess}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
};
