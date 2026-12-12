import MultipleLeadAssign, { canAssignCrmRecords } from "./MultipleLeadAssign";
import {
  CommonActions,
  useIsFocused,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import * as MailComposer from "expo-mail-composer";
import moment from "moment";
import React, { useEffect, useRef, useState } from "react";
import { useCallUiGuard } from "../../hooks/useCallUiGuard";
import { useAndroidCallModalReady } from "../../hooks/useAndroidCallModalReady";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  TextInput,
  StyleSheet,
  AppState,
  TouchableWithoutFeedback,
  Platform,
  Modal,
  Alert,
} from "react-native";
import ModalWithBlur from "../../myComponentsHRM/ModalWithBlur/ModalWithBlur";
import { useDispatch, useSelector } from "react-redux";
import Header from "../../components/Header";
import { myConsole } from "../../hooks/useConsole";
import { useGetLeadById } from "../../hooks/useCRMgetQuerry";
import useModal from "../../hooks/useModal";
import { useLeadHistory } from "../../hooks/useLeadHistory";
import { getSubmissionProject } from "../../utils/leadSubmissionProject";
import Container from "../../myComponents/Container/Container";
import DetailsLoading from "../../components/DetailsLoading";
import CustomBtn from "../../myComponents/CustomBtn/CustomBtn";
import CustomInput from "../../myComponents/CustomInput/CustomInput";
import CustomModelMessage from "../../myComponents/CustomModelMessage";
import CustomText from "../../myComponents/CustomText/CustomText";
import LeadStatusDropdown from "./component/LeadStatusDropdown";
import MainTitle from "../../myComponents/MainTitle/MainTitle";
import RowItem from "../../myComponents/RowItem/RowItem";
import { selectUser, setCallDetect } from "../../redux/userSlice";
import {
  collectionApi,
  leadStatusUpdate,
  useLatestMeetings,
} from "../../services/rootApi/leadApi";
import {
  addManualLeadPositiveStatuses,
  FOLLOWUP_REQUIRED_STATUSES,
  formatRoleName,
  inLeadStatus,
  NOTE_REQUIRED_STATUSES,
  roleEnum,
  statusObj,
} from "../../utils/data";
import {
  formatCallDuration,
  getTrackedCallDurationSeconds,
  isIgnoredCallDuration,
  isShortCallDuration,
  requiresPostCallStatus,
} from "../../utils/callOutcome";
import { queryKeyCRM } from "../../utils/queryKeys";
import { routeLead, routeMeeting } from "../../utils/routes";
import { routeUser } from "../../utils/routesHRM";
import { openWhatsApp } from "../../utils/openWhatsApp";
import AddNote from "./component/AddNote";
import NotesCard from "./component/NotesCard";
import LeadFollowups from "./component/LeadFollowups";
import TabButton from "./component/TabButton";
import MeetingInfo from "./component/MeetingInfo";
import { axiosInstance } from "../../services/authApi/axiosInstance";
import DatePickerExpo from "../../myComponents/DatePickerExpo/DatePickerExpo";
import CustomModal from "../../myComponents/CustomModal/CustomModal";
import { sendFollowUpNotification } from "../../services/rootApi/notificationApi";
import {
  checkPermission,
  formatDate,
  getInitials,
  truncateString,
} from "../../utils/commonFunctions";
import { useGetUserPermission } from "../../services/rootApi/permissionApi";
import { color } from "../../const/color";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import {
  headerIconWrapperStyle,
  shadowPrimaryColor,
} from "../../const/globalStyle";
import { AppToastHost, useAppToast } from "../../components/AppToast";
import type { AppToastHostHandle } from "../../components/AppToast";
import {
  refreshLeadSaveViews,
  saveLeadInteraction,
} from "../../utils/leadSaveFlow";
import type { LeadSaveProgress } from "../../utils/leadSaveFlow";
import {
  newLeadInteractionId,
  recordLeadSaveTiming,
} from "../../utils/leadSavePerformance";
import { initiateCall } from "../../services/rootApi/callApi";
import AssignmentRow from "./component/AssignmentRow";
import ActionButton from "./component/ActionButton";
import * as Clipboard from "expo-clipboard";
import { useFormik } from "formik";
import { changeStatusSchema } from "../../utils/validation";
import { createCallLog } from "../../services/rootApi/callLogsApi";
import CelebrationModal from "./component/CelebrationModal";
import {
  getDataJson,
  removeItemValue,
  storeData,
} from "../../hooks/useAsyncStorage";
import {
  CONFIRMED_CALL_MARKER,
  PENDING_CALL_KEY_LEAD,
  isConfirmedPendingCall,
} from "../../utils/pendingCallStorage";
import { getAppSettings } from "../../services/rootApi/api";
import { LeadFoldersModal } from "./component/LeadFolders";

type LeadEnquiry = {
  _id?: string;
  projectName?: string;
  source?: string;
  createdAt?: string;
};

const extractStringObj = (input: any) => {
  try {
    const parsedInput = typeof input === "string" ? JSON.parse(input) : input;

    // ✅ New Format -> Array
    if (Array.isArray(parsedInput)) {
      return parsedInput.map((obj) => {
        const formattedObj = {};
        let createdAt = obj?._at || null;

        Object.keys(obj || {}).forEach((key) => {
          if (key !== "_at") {
            const formattedKey = key
              .replace(/_/g, " ")
              .replace(/[^\w\s]/g, "")
              .trim();

            formattedObj[formattedKey] = obj[key];
          }
        });

        return {
          questions: formattedObj,
          createdAt,
        };
      });
    }

    // ✅ Old Format -> Object
    const result = {};

    for (let key in parsedInput) {
      if (parsedInput?.hasOwnProperty(key)) {
        const keyVal = key
          .replace(/_/g, " ")
          .replace(/[^\w\s]/g, "")
          .trim();

        result[keyVal] = parsedInput[key];
      }
    }

    return [
      {
        questions: result,
        createdAt: parsedInput?._at || null,
      },
    ];
  } catch (err) {
    return [];
  }
};

const formatDateTime = (date, time) => {
  let d = moment(date).format("DD/MM/YYYY") || "N/A";
  let h = moment(time).format("hh:mm A") || "N/A";
  return `${d}, ${h}`;
};

const combineDateAndTime = (dateStr, timeStr) => {
  return moment
    .utc({
      year: moment.utc(dateStr).year(),
      month: moment.utc(dateStr).month(), // 0-indexed (0 = January)
      date: moment.utc(dateStr).date(),
      hour: moment.utc(timeStr).hour(),
      minute: moment.utc(timeStr).minute(),
      second: moment.utc(timeStr).second(),
      millisecond: moment.utc(timeStr).millisecond(),
    })
    .toISOString();
};

const LeadsDetails = () => {
  const focused = useIsFocused();
  const callModalReady = useAndroidCallModalReady(focused);
  const queryClient = useQueryClient();
  const toast = useAppToast();
  const navigation = useNavigation();
  const { navigate } = useNavigation();
  const { user, lead } = useSelector(selectUser);

  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationStatus, setCelebrationStatus] = useState<string>("");

  const [callStartTime, setCallStartTime] = useState<number | null>(null);

  const appState = useRef(AppState.currentState);

  const [isCallTracking, setIsCallTracking] = useState(false);

  const [isDialerOpened, setIsDialerOpened] = useState(false);

  const isDialerOpenedRef = useRef(false);

  const dialRequestAcceptedRef = useRef(false);

  const isCallTrackingRef = useRef(false);

  const callLogWrites = useRef(new Map<string, Promise<any>>());
  const statusSubmissionBusy = useRef(false);
  const statusSaveProgress = useRef<LeadSaveProgress>({});
  const statusToastHost = useRef<AppToastHostHandle>(null);
  const closeStatusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenMounted = useRef(true);
  useEffect(() => {
    screenMounted.current = true;
    return () => {
      screenMounted.current = false;
      if (closeStatusTimer.current) clearTimeout(closeStatusTimer.current);
    };
  }, []);

  const callStartTimeRef = useRef<number | null>(null);

  const DURATION_THRESHOLD_SEC = 20 * 60; // 20 min
  // const DURATION_THRESHOLD_SEC = 30; // 20 sec
  // Temporary development-only offset to test the Hours field in the duration modal.
  // const TEST_CALL_INITIATED_AT_OFFSET_MS = __DEV__ ? 61 * 60 * 1000 : 0;
  const TEST_CALL_INITIATED_AT_OFFSET_MS = 0;
  const [showDurationEditor, setShowDurationEditor] = useState(false);
  const [editHours, setEditHours] = useState("");
  const [editMinutes, setEditMinutes] = useState("");
  const [editSeconds, setEditSeconds] = useState("");
  const [maxAllowedMinutes, setMaxAllowedMinutes] = useState(0);
  const [maxAllowedSeconds, setMaxAllowedSeconds] = useState(0);
  const pendingResumeRef = useRef<{
    initiatedAt: number;
    endTime: number;
  } | null>(null);
  const isResumingRef = useRef(false);
  const isHandlingResumeAlertRef = useRef(false);
  const resumeModalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const callReturnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dialerCancelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const isSubSupSrMng =
    user?.role === roleEnum?.sub_admin ||
    user?.role === roleEnum?.sup_admin ||
    user?.role === roleEnum?.sr_manager;

  const { params } = useRoute();

  const shouldTriggerCall = params?.triggerCall;
  const hasConsumedCallTriggerRef = useRef(false);

  const modalNote = useModal();
  const [activeTab, setActiveTab] = useState(1);
  const [followupNoteId, setFollowupNoteId] = useState<string | null>(null);
  useEffect(() => {
    if (activeTab !== 2) setFollowupNoteId(null);
  }, [activeTab]);
  // let detail = params?.item;
  // let detail = {};
  const details = params?.item;

  const selectLeadType = params?.selectLeadType ?? details?.type;

  const from = params?.from;
  const remindersActiveTab = params?.remindersActiveTab;
  //detail nam se state btao waha leadDetailById ka data save kro ##start
  // const { data: detail, isLoading: isLoadingQuery } = useGetLeadDetail(params?.item?._id);
  const {
    data: detail,
    isLoading: isLoadingQuery,
    isRefetching,
    isError: isLeadDetailError,
    error: leadDetailError,
    refetch: refetchLeadDetail,
  } = useGetLeadById(
    params?.item?._id,
    true,
    params?.selectLeadType ?? params?.item?.type,
  );
  const notesHistory = useLeadHistory(
    details?._id,
    user?._id,
    "notes",
    activeTab === 2,
    detail?.updatedAt,
    selectLeadType,
  );
  const [focusedNote, setFocusedNote] = useState<any>(null);
  useEffect(() => {
    setFocusedNote(null);
  }, [details?._id]);
  const noteItems =
    focusedNote &&
    !notesHistory.items.some((note) => note._id === focusedNote._id)
      ? [focusedNote, ...notesHistory.items]
      : notesHistory.items;
  const renderNotesFooter = () => {
    if (notesHistory.isPending || notesHistory.isFetchingNextPage) {
      return (
        <View style={{ padding: 14 }}>
          <ActivityIndicator
            color="#2E67BE"
            accessibilityLabel="Loading notes"
          />
        </View>
      );
    }
    if (!notesHistory.isError && !notesHistory.hasNextPage) return null;

    const retry = notesHistory.isError;
    const loadNextPage = !retry || notesHistory.isFetchNextPageError;
    return (
      <Pressable
        accessibilityRole="button"
        disabled={notesHistory.isFetching}
        onPress={() => {
          if (loadNextPage) {
            void notesHistory.fetchNextPage({ cancelRefetch: false });
          } else {
            void notesHistory.refetch();
          }
        }}
        style={{ padding: 14 }}
      >
        <CustomText
          style={{ color: retry ? "#B91C1C" : "#2E67BE", textAlign: "center" }}
        >
          {retry ? "Unable to load notes. Tap to retry." : "Load more"}
        </CustomText>
      </Pressable>
    );
  };

  const { data: appSettingsData } = useQuery({
    queryKey: ["getAppSettings"],
    queryFn: () => getAppSettings().then((res) => res?.data),
    staleTime: 5 * 60 * 1000,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const canShowCancelBtn =
    appSettingsData?.data?.calling?.canDismissStatusModalAfterCall ?? true;

  const useLatest = useLatestMeetings(params?.item?._id);

  const dispatch = useDispatch();
  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState(false);
  const [timePickerKey, setTimePickerKey] = useState(0);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);

  const [callMeta, setCallMeta] = useState<{
    initiatedAt: number | null;
    finishedAt: number | null;
  } | null>(null);
  const callMetaRef = useRef(callMeta);
  callMetaRef.current = callMeta;

  //
  const [isLoading, setIsLoading] = useState(false);
  const [fields, setFields] = useState({
    comments: "",
    status: "",
    statusInfo: "",
  });
  const [isLoadingDelete, setIsLoadingDelete] = useState<string | null>(null);
  const [showChangeStatusPopup, setShowChangeStatusPopup] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [isStatusPopupFromCall, setIsStatusPopupFromCall] = useState(false);
  const callDurationInSeconds = getTrackedCallDurationSeconds(callMeta);
  const isShortCallFromCall =
    isStatusPopupFromCall && isShortCallDuration(callDurationInSeconds);
  const postCallStatusRequired =
    isStatusPopupFromCall && requiresPostCallStatus(callDurationInSeconds);

  useEffect(() => {
    if (showChangeStatusPopup) return;
    setFields({
      comments: detail?.comments ?? "",
      status: detail?.status ?? "",
      statusInfo: detail?.statusInfo ?? "",
    });
  }, [detail, showChangeStatusPopup]);

  useEffect(() => {
    if (!showChangeStatusPopup && !statusSubmissionBusy.current)
      statusSaveProgress.current = {};
  }, [showChangeStatusPopup]);

  const [isMailAvail, setIsMailAvail] = useState(false);

  const isAdminOrAssigne =
    user?.role === "sup_admin" ||
    user?.role === "sr_manager" ||
    user?.role === "team_lead" ||
    user?.role === "sub_admin" ||
    detail?.assign?._id === user?._id;

  const [noteUpdate, setNoteUpdate] = useState<any>(null);

  const [tdForFUT, setTdForFUT] = useState<{
    date: string | null;
    time: string | null;
  }>({
    date: null,
    time: null,
  });

  const FUTModal = useModal();
  const { beginCallUi, endCallUi } = useCallUiGuard(
    showChangeStatusPopup ||
      FUTModal.visible ||
      showDurationEditor ||
      showCelebration,
  );

  const isLeadEdit =
    (user?.role === roleEnum?.sup_admin ||
      user?.role === roleEnum?.sub_admin) &&
    detail?._id;

  const handleConvertToMeeting = () => {
    navigate(routeMeeting.MeetingsNavigator, {
      params: {
        detail: {
          lead: {
            _id: details?._id,
          },
        },
      },
      screen: routeMeeting.AddMeeting,
      initial: false,
    });
  };

  const handleCelebrationCreateMeeting = () => {
    setShowCelebration(false);
    navigate(routeMeeting.MeetingsNavigator, {
      params: {
        detail: {
          lead: { _id: detail?._id },
          status: celebrationStatus,
          userId: user?._id,
        },
      },
      screen: routeMeeting.AddMeeting,
      initial: false,
    });
  };

  const handleStatusUpdate = async () => {
    setIsLoading(true);
    try {
      let validate = () => {
        for (const key in fields) {
          if (fields.hasOwnProperty(key)) {
            if (!fields[key]) {
              return false;
            }
          }
        }
        return true;
      };
      if (true) {
        let sendData = {
          ...(fields.comments && { comments: fields.comments }),
          ...(fields.status && { status: fields.status }),
          ...(fields.statusInfo && { statusInfo: fields.statusInfo }),
          ...(fields.status === "followUp_required" && {
            followUpTime: combineDateAndTime(tdForFUT.date, tdForFUT.time),
          }),
        };

        let res = await leadStatusUpdate({
          id: detail?._id,
          type: selectLeadType ?? detail?.type,
          data: sendData,
        });

        queryClient.invalidateQueries({
          queryKey: [queryKeyCRM.getLeadDetailById, detail?._id],
        });
        queryClient.invalidateQueries({
          queryKey: [queryKeyCRM.getLead],
        });
        // queryClient.invalidateQueries({
        //   queryKey: [queryKeyCRM.getLead],
        // });
        toast.success(res?.data?.message || "Operation successful");
        // await dispatch(getAllLeadFunc());
        // setIsVisible(true);
        // setMessage(res?.data);
        // navigate(routeLead.allLead);
      }
    } catch (err) {
      myConsole("err in leadStatusUpdate", err);
      toast.error(err?.response?.data ?? "Server error");
    } finally {
      setIsLoading(false);
      FUTModal.closeModal();
    }
  };

  const onChange = (key, value) => {
    setFields((prev) => {
      return { ...prev, [key]: value };
    });
  };
  const openMail = (mailAddress) => {
    MailComposer.composeAsync({
      recipients: [`${mailAddress}`],
    });
  };

  useEffect(() => {
    async function checkAvailabilityMail() {
      let isMailAvailTemp = await MailComposer.isAvailableAsync();
      setIsMailAvail(isMailAvailTemp);
    }
    checkAvailabilityMail();
  }, []);

  const navToCall = async () => {
    if (isDialerOpenedRef.current || isCallTrackingRef.current) return;
    try {
      beginCallUi();
      // Arm the AppState listener before opening iOS' native Call/Cancel
      // prompt. A real call can background the app before this promise
      // continuation gets a chance to run.
      dialRequestAcceptedRef.current = false;
      setIsDialerOpened(true);
      isDialerOpenedRef.current = true;

      await Linking.openURL(`tel:+${detail?.clientMobile}`);

      dialRequestAcceptedRef.current = true;

      if (callStartTimeRef.current) {
        await storeData(
          PENDING_CALL_KEY_LEAD,
          JSON.stringify({
            leadId: detail?._id,
            initiatedAt: callStartTimeRef.current,
            confirmation: CONFIRMED_CALL_MARKER,
          }),
        );
      }

      await dispatch(
        setCallDetect({
          isCall: true,
          leadId: detail?._id,
        }),
      );
    } catch (err) {
      endCallUi();
      if (callReturnTimerRef.current) {
        clearTimeout(callReturnTimerRef.current);
        callReturnTimerRef.current = null;
      }
      isCallTrackingRef.current = false;
      callStartTimeRef.current = null;
      setIsCallTracking(false);
      setCallStartTime(null);
      setCallMeta(null);
      dialRequestAcceptedRef.current = false;
      setIsDialerOpened(false);
      isDialerOpenedRef.current = false;
      await removeItemValue(PENDING_CALL_KEY_LEAD);
      dispatch(setCallDetect({ isCall: false, leadId: null }));
      console.log("❌ Call error", err);
    }
  };

  const handleCallEnd = (initiatedAt: number, endTime: number) => {
    const diffSec = Math.floor((endTime - initiatedAt) / 1000);
    console.log(
      "📞 TOTAL CALL DURATION =>",
      formatCallDuration(diffSec),
      `(${diffSec} sec)`,
    );

    if (isIgnoredCallDuration(diffSec)) {
      endCallUi();
      pendingResumeRef.current = null;
      setShowDurationEditor(false);
      setShowChangeStatusPopup(false);
      setIsStatusPopupFromCall(false);
      setCallMeta(null);
      toast.info("Call was too short. No call log was recorded.");
      return;
    }

    if (isShortCallDuration(diffSec)) {
      pendingResumeRef.current = null;
      setShowDurationEditor(false);
      setShowChangeStatusPopup(false);
      setIsStatusPopupFromCall(false);
      setCallMeta(null);
      endCallUi();
      toast.info(
        "Positive outcomes are available after a meaningful conversation. This brief call is classified as Not Connected.",
        { duration: 4000 },
      );
      // Pass completed timestamps directly: React state is asynchronous, and
      // this path intentionally never mounts the status form.
      void hitCreateCallLog(
        undefined,
        { initiatedAt, finishedAt: endTime },
        false,
      );
      return;
    }

    if (diffSec > DURATION_THRESHOLD_SEC) {
      endCallUi();
      // Calls longer than 20 minutes are not reliable enough to log. Do not
      // show a status/duration modal or create a call log for them.
      pendingResumeRef.current = null;
      setShowDurationEditor(false);
      setShowChangeStatusPopup(false);
      setIsStatusPopupFromCall(false);
      setCallMeta(null);
      return;
    }

    // normal flow — set callMeta and show change status popup
    setIsStatusPopupFromCall(true);
    setCallMeta({ initiatedAt, finishedAt: endTime });
    if (requiresPostCallStatus(diffSec)) {
      setFields((prev) => ({ ...prev, status: "", statusInfo: "" }));
    }
    setShowChangeStatusPopup(true);
  };

  const confirmEditedDuration = () => {
    if (!pendingResumeRef.current) return;

    const hours = maxAllowedMinutes > 60 ? parseInt(editHours || "0", 10) : 0;
    const mins = parseInt(editMinutes || "0", 10);
    const secs = parseInt(editSeconds || "0", 10);
    const { initiatedAt } = pendingResumeRef.current;
    const adjustedFinishedAt =
      initiatedAt + (hours * 60 * 60 + mins * 60 + secs) * 1000;

    setShowDurationEditor(false);
    pendingResumeRef.current = null;
    setIsStatusPopupFromCall(true);
    setCallMeta({ initiatedAt, finishedAt: adjustedFinishedAt });
    if (
      requiresPostCallStatus(
        getTrackedCallDurationSeconds({
          initiatedAt,
          finishedAt: adjustedFinishedAt,
        }),
      )
    ) {
      setFields((prev) => ({ ...prev, status: "", statusInfo: "" }));
    }
    setShowChangeStatusPopup(true);
  };

  const formatCallInitiatedAt = (timestamp?: number | null) => {
    if (!timestamp) return "";

    const initiatedDate = new Date(timestamp);
    const isToday = new Date().toDateString() === initiatedDate.toDateString();
    const time = initiatedDate.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    return isToday
      ? time
      : `${initiatedDate.toLocaleDateString("en-US", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}, ${time}`;
  };

  const resumePendingCallIfAny = async () => {
    if (isResumingRef.current || isHandlingResumeAlertRef.current) return;

    const pending = await getDataJson(PENDING_CALL_KEY_LEAD);
    if (!pending) return;
    if (!isConfirmedPendingCall(pending)) {
      await removeItemValue(PENDING_CALL_KEY_LEAD);
      return;
    }
    if (!pending?.initiatedAt) return;

    // only resume if this is the right lead
    if (pending?.leadId && pending.leadId !== detail?._id) return;

    isResumingRef.current = true;
    beginCallUi();
    const endTime = Date.now();

    await removeItemValue(PENDING_CALL_KEY_LEAD);

    const diffSec = Math.floor((endTime - pending.initiatedAt) / 1000);
    console.log(
      "📞 RECOVERED CALL ELAPSED DURATION =>",
      formatCallDuration(diffSec),
      `(${diffSec} sec)`,
    );

    if (isIgnoredCallDuration(diffSec)) {
      pendingResumeRef.current = null;
      setShowDurationEditor(false);
      setShowChangeStatusPopup(false);
      setIsStatusPopupFromCall(false);
      setCallMeta(null);
      isResumingRef.current = false;
      endCallUi();
      return;
    }

    if (diffSec > DURATION_THRESHOLD_SEC) {
      pendingResumeRef.current = null;
      setShowDurationEditor(false);
      setShowChangeStatusPopup(false);
      setIsStatusPopupFromCall(false);
      setCallMeta(null);
      isResumingRef.current = false;
      endCallUi();
      return;
    }
    const initiatedDate = new Date(pending.initiatedAt);
    const isToday = new Date().toDateString() === initiatedDate.toDateString();
    const formattedTime = initiatedDate.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    const formattedDateTime = isToday
      ? formattedTime
      : `${initiatedDate.toLocaleDateString("en-US", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}, ${formattedTime}`;
    const leadName = detail?.clientName || "N/A";
    const leadMobile = detail?.clientMobile || "N/A";

    // Android alerts change AppState too; do not run a second call-return flow.
    isHandlingResumeAlertRef.current = true;
    isCallTrackingRef.current = false;
    isDialerOpenedRef.current = false;
    callStartTimeRef.current = null;
    setIsCallTracking(false);
    setIsDialerOpened(false);
    setCallStartTime(null);

    Alert.alert(
      "Missed Call Log",
      `Lead: ${leadName}\nMobile: ${leadMobile}\n\nA call was initiated at ${formattedDateTime}.\n\nPlease log this call to update your call records.`,
      [
        {
          text: "OK",
          onPress: () => {
            resumeModalTimerRef.current = setTimeout(() => {
              resumeModalTimerRef.current = null;
              isHandlingResumeAlertRef.current = false;
              isResumingRef.current = false;
              handleCallEnd(pending.initiatedAt, endTime);
            }, 300);
          },
        },
      ],
      { cancelable: false },
    );
  };

  useEffect(() => {
    //console.log("🟢 AppState Listener Mounted");

    const onCallAppStateChange = (nextAppState: string) => {
      // console.log("━━━━━━━━━━━━━━━━━━━━━━");
      // console.log("📱 AppState Changed");
      // console.log("Previous State =>", appState.current);
      // console.log("Next State =>", nextAppState);
      // console.log("isDialerOpened =>", isDialerOpened);
      // console.log("isCallTracking =>", isCallTracking);
      // console.log("callStartTime =>", callStartTime);

      // After the user presses Call, iOS can emit a transient `active` state
      // before it backgrounds the app. Keep the dial intent armed during this
      // hand-off; only a stable active state means that the prompt was closed.
      if (nextAppState !== "active" && dialerCancelTimerRef.current) {
        clearTimeout(dialerCancelTimerRef.current);
        dialerCancelTimerRef.current = null;
      }
      if (nextAppState !== "active" && callReturnTimerRef.current) {
        clearTimeout(callReturnTimerRef.current);
        callReturnTimerRef.current = null;
      }

      // App moved to background AFTER user clicked CALL
      if (isDialerOpenedRef.current && nextAppState === "background") {
        // console.log("✅ CALL START DETECTED");

        const startTime = Date.now() - TEST_CALL_INITIATED_AT_OFFSET_MS;

        setCallStartTime(startTime);

        callStartTimeRef.current = startTime;

        setCallMeta({
          initiatedAt: startTime,
          finishedAt: null,
        });

        setIsCallTracking(true);

        isCallTrackingRef.current = true;

        // Persist on the real background transition. iOS can suspend the JS
        // continuation of Linking.openURL while the phone call is active, so
        // waiting for that continuation would lose killed-app call recovery.
        storeData(
          PENDING_CALL_KEY_LEAD,
          JSON.stringify({
            leadId: detail?._id,
            initiatedAt: startTime,
            confirmation: CONFIRMED_CALL_MARKER,
          }),
        ).catch((error) => console.log("Pending lead call save error", error));

        setIsDialerOpened(false);

        isDialerOpenedRef.current = false;

        setIsDialerOpened(false);

        // console.log("✅ isCallTracking TRUE");
        // console.log("✅ isDialerOpened FALSE");
      }

      // User returned to app
      // User returned to app
      if (appState.current !== "active" && nextAppState === "active") {
        console.log("🟡 APP RETURNED TO FOREGROUND");
        if (callStartTimeRef.current && isCallTrackingRef.current) {
          const endTime = Date.now();

          const initiatedAt = callStartTimeRef.current;
          if (callReturnTimerRef.current) {
            clearTimeout(callReturnTimerRef.current);
          }
          callReturnTimerRef.current = setTimeout(
            () => {
              callReturnTimerRef.current = null;
              // A second dialer/notification transition can interrupt the delay.
              // Retain tracking/pending data until a subsequent stable return.
              if (
                AppState.currentState !== "active" ||
                appState.current !== "active"
              )
                return;

              // The Call/Cancel prompt can briefly change AppState. Only finish
              // the flow after Linking confirms that the dial request returned
              // successfully; otherwise discard the candidate call.
              if (!dialRequestAcceptedRef.current) {
                setCallMeta(null);
                setCallStartTime(null);
                setIsCallTracking(false);
                isCallTrackingRef.current = false;
                callStartTimeRef.current = null;
                removeItemValue(PENDING_CALL_KEY_LEAD);
                dispatch(setCallDetect({ isCall: false, leadId: null }));
                endCallUi();
                return;
              }

              removeItemValue(PENDING_CALL_KEY_LEAD);
              handleCallEnd(initiatedAt, endTime);
              setCallStartTime(null);
              setIsCallTracking(false);
              isCallTrackingRef.current = false;
              callStartTimeRef.current = null;
              dialRequestAcceptedRef.current = false;
              dispatch(setCallDetect({ isCall: false, leadId: null }));
            },
            Platform.OS === "android" ? 600 : 350,
          );
        }
      }

      if (
        nextAppState === "active" &&
        isDialerOpenedRef.current &&
        !isCallTrackingRef.current
      ) {
        if (dialerCancelTimerRef.current) {
          clearTimeout(dialerCancelTimerRef.current);
        }
        dialerCancelTimerRef.current = setTimeout(() => {
          dialerCancelTimerRef.current = null;
          if (
            appState.current !== "active" ||
            !isDialerOpenedRef.current ||
            isCallTrackingRef.current
          ) {
            return;
          }

          setIsDialerOpened(false);
          isDialerOpenedRef.current = false;
          dialRequestAcceptedRef.current = false;
          removeItemValue(PENDING_CALL_KEY_LEAD);
          dispatch(setCallDetect({ isCall: false, leadId: null }));
          endCallUi();
        }, 750);
      }

      appState.current = nextAppState;
    };
    const subscription = AppState.addEventListener(
      "change",
      onCallAppStateChange,
    );

    return () => {
      // console.log("🔴 AppState Listener Removed");

      subscription.remove();
      if (callReturnTimerRef.current) {
        clearTimeout(callReturnTimerRef.current);
        callReturnTimerRef.current = null;
      }
      if (dialerCancelTimerRef.current) {
        clearTimeout(dialerCancelTimerRef.current);
        dialerCancelTimerRef.current = null;
      }
    };
  }, [detail?._id, endCallUi]);

  useEffect(
    () => () => {
      if (resumeModalTimerRef.current)
        clearTimeout(resumeModalTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!shouldTriggerCall) {
      hasConsumedCallTriggerRef.current = false;
      return;
    }

    if (!detail?._id || hasConsumedCallTriggerRef.current) return;

    // `triggerCall` represents a user click, not persistent screen state.
    // Consume it before opening iOS' native call confirmation prompt so an
    // app restart/route restoration cannot initiate the same call again.
    hasConsumedCallTriggerRef.current = true;
    (navigation as any).setParams({ triggerCall: false });
    navToCall();
  }, [shouldTriggerCall, detail?._id, navigation]);

  useEffect(() => {
    if (detail?._id) {
      resumePendingCallIfAny();
    }
  }, [detail?._id]);

  const deleteNotes = async (notesId: any) => {
    try {
      setIsLoadingDelete(notesId);

      const res = await axiosInstance.delete(
        `api/lead/notes/${detail?._id}/${notesId}`,
      );

      toast.success(res?.data?.message || "Note deleted successfully");

      refetchLeadDetail();
    } catch (err: any) {
      myConsole("errrrr", err);
      toast.error(err?.response?.data?.message || "Failed to delete note");
    } finally {
      setIsLoadingDelete("");
    }
  };

  const hitCreateCallLog = async (
    statusAfterCall?: string,
    completedCall = callMeta,
    showSuccessToast = true,
    options: {
      interactionId?: string;
      deferRefresh?: boolean;
      propagateError?: boolean;
    } = {},
  ) => {
    const interactionId = options.interactionId || newLeadInteractionId();
    try {
      if (!completedCall?.initiatedAt || !completedCall?.finishedAt) {
        recordLeadSaveTiming({
          interactionId,
          stage: "call_write",
          durationMs: 0,
          outcome: "skipped",
        });
        return;
      }
      const durationInSec = Math.floor(
        (completedCall.finishedAt - completedCall.initiatedAt) / 1000,
      );
      if (
        isIgnoredCallDuration(durationInSec) ||
        durationInSec > DURATION_THRESHOLD_SEC
      ) {
        if (screenMounted.current && completedCall === callMetaRef.current)
          setCallMeta(null);
        recordLeadSaveTiming({
          interactionId,
          stage: "call_write",
          durationMs: 0,
          outcome: "skipped",
        });
        return;
      }
      if (requiresPostCallStatus(durationInSec) && !statusAfterCall) return;

      let callType: "not_connected" | "positive" | "negative" | "connected" =
        "connected";

      // ❌ very short call
      if (durationInSec < 12) {
        callType = "not_connected";
      }

      // ✅ status based
      if (statusAfterCall) {
        const positiveStatuses = [
          "deal_booked",
          "active_hot",
          "meeting_done",
          "meeting_scheduled",
          "claimed",
          "followUp_required",
          "call_back",
          "active_cold",
          "nr_event",
          "assign",
          "re_assigned",
        ];

        const negativeStatuses = [
          "not_interested",
          "not_interested_buy_later",
          "lost",
          "disqualified",
          "wrong_details",
          "deal_cancelled",
          "not_able_to_connect",
          "no_response",
          "broker",
        ];

        const neutralStatuses = [
          "followUp_required",
          "call_back",
          "active_cold",
          "nr_event",
          "assign",
          "re_assigned",
        ];

        if (positiveStatuses.includes(statusAfterCall)) {
          callType = "positive";
        } else if (negativeStatuses.includes(statusAfterCall)) {
          callType = "negative";
        } else if (neutralStatuses.includes(statusAfterCall)) {
          callType = "connected";
        }
      }

      // ❌ cancel case
      if (!statusAfterCall && durationInSec >= 12) {
        callType = "connected";
      }

      // Calls up to and including 60 seconds are always not connected,
      // regardless of a stale or tampered positive status selection.
      if (isShortCallDuration(durationInSec)) {
        callType = "not_connected";
      }

      const leadId = detail?._id;
      const callKey = JSON.stringify([
        user?._id,
        leadId,
        completedCall.initiatedAt,
        completedCall.finishedAt,
      ]);
      let pending = callLogWrites.current.get(callKey);
      if (!pending) {
        pending = createCallLog(
          {
            userId: user?._id,
            leadId,
            type: callType,
            initiatedAt: new Date(completedCall.initiatedAt).toISOString(),
            finishedAt: new Date(completedCall.finishedAt).toISOString(),
            ...(statusAfterCall && { leadStatusAfterCall: statusAfterCall }),
          },
          { interactionId, stage: "call_write", deferActivityRefresh: true },
        ).then((response) => {
          if (!response?.success)
            throw new Error(response?.message || "Failed to save call log.");
          return response;
        });
        callLogWrites.current.set(callKey, pending);
      }
      let result;
      try {
        result = await pending;
      } catch (error) {
        callLogWrites.current.delete(callKey);
        throw error;
      }
      if (screenMounted.current) {
        if (showSuccessToast)
          toast.success(result.message || "Call log created successfully.");
        if (completedCall === callMetaRef.current) setCallMeta(null);
      }
      if (!options.deferRefresh)
        void refreshLeadSaveViews(queryClient, leadId, interactionId);
    } catch (error: any) {
      if (options.propagateError) throw error;
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Could not save the call log.",
      );
    }
  };

  // useEffect(() => {
  //   if (!!detail?.statusChangedAt) {
  //     setTdForFUT({
  //       date: detail?.followUpTime || null,
  //       time: detail?.followUpTime || null,
  //     });
  //   }
  // }, [detail?.statusChangedAt]);

  const [notiMsg, setNotiMsg] = useState("");
  const [showNotiPopup, setShowNotiPopup] = useState(false);
  const [isNotificationLoading, setIsNotificationLoading] = useState(false);

  const closeAllModalsSafely = () => {
    if (closeStatusTimer.current) clearTimeout(closeStatusTimer.current);
    const closeOuter = () => {
      closeStatusTimer.current = null;
      setShowActionsMenu(false);
      setShowChangeStatusPopup(false);
      setIsStatusPopupFromCall(false);
    };
    if (FUTModal.visible) {
      FUTModal.closeModal();
      // Dismiss nested native modals in order on Android.
      closeStatusTimer.current = setTimeout(closeOuter, 150);
    } else {
      closeOuter();
    }
  };

  const handleSubmit = async () => {
    try {
      if (!notiMsg.trim()) {
        toast.error("Please enter a message.");
        return;
      }

      setIsNotificationLoading(true);

      let payload = {
        leadId: detail?._id,
        message: notiMsg,
      };

      // API call
      let res = await sendFollowUpNotification(payload);

      // ✅ Extract proper message from response
      const successMsg =
        res?.data?.message || res?.message || "Notification sent successfully!";

      toast.success(successMsg);

      setNotiMsg("");
      setShowNotiPopup(false);

      queryClient.invalidateQueries({
        queryKey: [queryKeyCRM.getLeadDetailById, detail?._id],
      });
      queryClient.invalidateQueries({
        queryKey: [queryKeyCRM.getLead],
      });
    } catch (err) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to send notification";
      toast.error(errMsg);
    } finally {
      setIsNotificationLoading(false);
      setNotiMsg("");
      setShowNotiPopup(false);
    }
  };

  const requiresStatusFollowUp = FOLLOWUP_REQUIRED_STATUSES.includes(fields.status);
  const requiresStatusNote = (selectLeadType ?? detail?.type) !== "calling_data" &&
    NOTE_REQUIRED_STATUSES.includes(fields.status);
  const missingStatusFollowUp = requiresStatusFollowUp && (!tdForFUT.date || !tdForFUT.time);

  const handleChangeStatusSubmit = async () => {
    if (statusSubmissionBusy.current) return;
    try {
      if (!fields?.status) {
        toast.error("Please select status.", {}, statusToastHost.current);
        return;
      }

      if (
        isShortCallFromCall &&
        addManualLeadPositiveStatuses.includes(fields.status)
      ) {
        toast.error(
          "Positive outcomes are available after a meaningful conversation. Please choose the outcome that best matches this brief interaction.",
          {},
          statusToastHost.current,
        );
        return;
      }

      if (missingStatusNote) {
        toast.error("Note is required for this status.", {}, statusToastHost.current);
        return;
      }

      if (missingStatusFollowUp) {
        toast.error("Select both a follow-up date and time for this status.", {}, statusToastHost.current);
        return;
      }

      statusSubmissionBusy.current = true;
      setStatusLoading(true);
      Keyboard.dismiss();
      const leadId = detail?._id;
      const completedCall = callMeta;
      const payload = {
        status: fields.status,
        ...(fields.statusInfo && { statusInfo: fields.statusInfo }),
        ...(formik.values.note && { note: formik.values.note }),
        ...(tdForFUT?.date &&
          tdForFUT?.time && {
            followUpTime: combineDateAndTime(tdForFUT.date, tdForFUT.time),
          }),
      };
      await saveLeadInteraction({
        progress: statusSaveProgress.current,
        fingerprint: JSON.stringify([
          leadId,
          payload,
          completedCall?.initiatedAt,
          completedCall?.finishedAt,
        ]),
        status: fields.status,
        writeStatus: (interactionId) =>
          leadStatusUpdate({
            id: leadId,
            type: selectLeadType ?? detail?.type,
            data: payload,
            timing: {
              interactionId,
              stage: "status_write",
              deferActivityRefresh: true,
            },
          }),
        writeCall: (interactionId) =>
          hitCreateCallLog(fields.status, completedCall, false, {
            interactionId,
            deferRefresh: true,
            propagateError: true,
          }),
        onSaved: (response) => {
          if (!screenMounted.current) return;
          closeAllModalsSafely();
          setTdForFUT({ date: null, time: null });
          formik.resetForm();
          setFields((prev) => ({ ...prev, statusInfo: "" }));
          toast.success(
            typeof response === "string"
              ? response
              : response?.message || "Status updated successfully.",
          );
          if (
            fields.status === "meeting_scheduled" ||
            fields.status === "meeting_done"
          ) {
            setTimeout(() => {
              if (!screenMounted.current) return;
              setCelebrationStatus(fields.status);
              setShowCelebration(true);
            }, 250);
          }
        },
        refresh: (interactionId) =>
          refreshLeadSaveViews(queryClient, leadId, interactionId),
      });
    } catch (error: any) {
      const body = error?.response?.data;
      const message =
        (typeof body === "string" ? body : body?.message) ||
        error?.message ||
        "Could not save. Please try again.";
      toast.error(
        statusSaveProgress.current.statusSaved
          ? `Status saved. Call log failed. Tap Submit to retry. ${message}`
          : message,
        {},
        statusToastHost.current,
      );
    } finally {
      statusSubmissionBusy.current = false;
      if (screenMounted.current) setStatusLoading(false);
    }
  };

  const formik = useFormik({
    initialValues: {
      status: fields?.status || "",
      note: "",
    },
    enableReinitialize: true,
    validationSchema: changeStatusSchema,
    onSubmit: (values) => {
      setFields((prev) => ({
        ...prev,
        status: values.status,
        comments: values.note,
      }));
      handleChangeStatusSubmit();
    },
  });
  const missingStatusNote = requiresStatusNote && !formik.values.note?.trim();

  useEffect(() => {
    if (
      !isShortCallFromCall ||
      !addManualLeadPositiveStatuses.includes(fields?.status)
    ) {
      return;
    }

    setFields((prev) => ({
      ...prev,
      status: "",
      statusInfo: "",
    }));
    formik.setFieldValue("status", "", false);
  }, [isShortCallFromCall, fields?.status]);

  const { data: permission = {} } = useGetUserPermission(user?._id);
  const assignableRecord = detail?._id ? detail : details;
  const assignmentType = selectLeadType ?? assignableRecord?.type;
  const canReassignRecord =
    !!assignableRecord?._id &&
    canAssignCrmRecords(permission, assignmentType, user?.role);

  const canEditLead = checkPermission(
    permission,
    selectLeadType === "calling_data" ? "CallingData" : "Leads",
    "edit",
    user?.role,
  );

  const handleCall = async (leadId: any) => {
    try {
      const res = await initiateCall({ leadId });

      const successMsg =
        res?.message || res?.data?.message || "Call initiated successfully";

      toast.success(successMsg);

      myConsole("Call started", res);
    } catch (err: any) {
      const errorMsg =
        err?.message ||
        err?.response?.data?.message ||
        "Failed to initiate call";

      toast.error(errorMsg);

      myConsole("Call failed", err);
    }
  };

  const roundToNext5Min = (date: Date) => {
    const d = new Date(date);
    const minutes = d.getMinutes();
    const remainder = minutes % 5;

    if (remainder !== 0) {
      d.setMinutes(minutes + (5 - remainder));
    }

    d.setSeconds(0);
    d.setMilliseconds(0);
    return d;
  };

  const handleCopy = async (text: any) => {
    if (!text) return;
    await Clipboard.setStringAsync(text);
    toast?.success?.("Copied to clipboard");
  };

  const isFUTSubmitDisabled = !tdForFUT?.date || !tdForFUT?.time;

  // 🔥 Activity Summary Data
  const lastActivityTime = detail?.updatedAt || detail?.createdAt;

  const totalCalls = detail?.callCount || 0;
  const totalNotes = detail?.historyCounts?.notes ?? 0;
  const totalStatusChanges = detail?.historyCounts?.statusChanges ?? 0;

  const filteredLeadStatus = inLeadStatus
    .filter(
      (s) =>
        s._id !== "assign" &&
        s._id !== "re_assigned" &&
        (!isShortCallFromCall ||
          !addManualLeadPositiveStatuses.includes(s._id)),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const unActionableStatuses = ["claimed", "assign", "re_assigned", "new"];

  const handleChangeStatusToClaim = async (id: any) => {
    try {
      const payload = {
        status: "claimed",
      };

      const res = await leadStatusUpdate({
        id,
        data: payload,
      });

      toast.success(res?.data?.message || "Status updated successfully");

      queryClient.invalidateQueries({
        queryKey: [queryKeyCRM.getLeadDetailById, id],
      });
      queryClient.invalidateQueries({
        queryKey: [queryKeyCRM.getLead],
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update status");
    }
  };

  // && / || preserve operand values: an empty short-call status otherwise
  // reaches Android accessibilityState.disabled as "" and crashes Fabric.
  const isSubmitDisabled = !fields.status || missingStatusNote || missingStatusFollowUp;

  useEffect(() => {
    if (showChangeStatusPopup) {
      setShowActionsMenu(false);
      // The visible-UI layout lease is already acquired before releasing the
      // dial intent lease, so a due reminder cannot race this modal hand-off.
      endCallUi();
    }
  }, [showChangeStatusPopup, endCallUi]);

  const pendingCallOnUnmount = useRef<() => void>(() => {});
  pendingCallOnUnmount.current = () => {
    if (
      !statusSubmissionBusy.current &&
      (!postCallStatusRequired || statusSaveProgress.current.statusSaved) &&
      callMeta?.initiatedAt &&
      callMeta?.finishedAt
    ) {
      void hitCreateCallLog(
        statusSaveProgress.current.statusSaved
          ? statusSaveProgress.current.status
          : undefined,
        callMeta,
        false,
      );
    }
  };
  useEffect(() => () => pendingCallOnUnmount.current(), []);

  const enquiries: LeadEnquiry[] = Array.isArray(detail?.enquiries)
    ? [...detail.enquiries]
    : [];
  if (detail?.originalEnquiry) enquiries.unshift(detail.originalEnquiry);
  enquiries.sort(
    (a, b) =>
      (Date.parse(b.createdAt ?? "") || 0) -
      (Date.parse(a.createdAt ?? "") || 0),
  );

  const hasValidAdditionalQuestionsV2 =
    Array.isArray(detail?.additionalQuestionsV2) &&
    detail.additionalQuestionsV2.some(
      (item) => Array.isArray(item?.questions) && item.questions.length > 0,
    );

  const additionalQuestionsData = hasValidAdditionalQuestionsV2
    ? detail.additionalQuestionsV2
    : detail?.additionalQuestions
      ? extractStringObj(detail.additionalQuestions)
      : [];

  const showContactDetails =
    user?.role === roleEnum?.sup_admin || user?.role === roleEnum?.sub_admin;

  const canShowContactDetails =
    !["assign", "new", "re_assigned"].includes(detail?.status) ||
    user?.role === roleEnum?.sup_admin ||
    user?.role === roleEnum?.sub_admin;

  const handleLeadDetailsBack = () => {
    if (from === "reminders") {
      navigation.navigate("Reminders", { remindersActiveTab });
    } else if (from === "callLogs" || from === "notifications") {
      navigation.goBack();
    } else {
      navigate(routeLead.allLead, { tabType: selectLeadType ?? detail?.type });
    }
  };

  if (isLoadingQuery) {
    const isCallingData = selectLeadType === "calling_data";
    return (
      <Container>
        <Header
          title={isCallingData ? "Calling Data Info" : "Lead Details"}
          onBack={handleLeadDetailsBack}
        />
        <DetailsLoading
          label={
            isCallingData ? "Loading calling data" : "Loading lead details"
          }
        />
      </Container>
    );
  }

  const leadDetailErrorStatus = (leadDetailError as any)?.response?.status;
  const leadDetailUnavailable =
    !detail?._id ||
    (isLeadDetailError && [403, 404].includes(leadDetailErrorStatus));

  if (leadDetailUnavailable) {
    const unavailableMessage =
      leadDetailErrorStatus === 403
        ? "You do not have permission to view this lead."
        : leadDetailErrorStatus === 404 || !isLeadDetailError
          ? "Lead details were not found."
          : "Unable to load lead details. Please try again.";

    return (
      <Container>
        <Header title="Lead Details" onBack={handleLeadDetailsBack} />
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 28,
          }}
        >
          <MaterialIcons
            name="info-outline"
            size={42}
            color={color.mainTxtColor}
          />
          <CustomText
            style={{
              color: color.mainTxtColor,
              fontSize: 16,
              textAlign: "center",
              marginTop: 12,
              marginBottom: 20,
            }}
          >
            {unavailableMessage}
          </CustomText>
          {leadDetailErrorStatus !== 403 && leadDetailErrorStatus !== 404 && (
            <CustomBtn
              title="Try Again"
              onPress={() => refetchLeadDetail()}
              containerStyle={{ width: "100%", marginBottom: 12 }}
            />
          )}
          <CustomBtn
            title="Go Back"
            onPress={handleLeadDetailsBack}
            containerStyle={{ width: "100%" }}
          />
        </View>
      </Container>
    );
  }

  // myConsole("tdForFUTtt", tdForFUT);
  // myConsole("detail?", detail);
  // myConsole("additionalQuestions =>", detail?.additionalQuestions);
  // myConsole("additionalQuestionsv2 =>", detail?.additionalQuestionsV2);
  // myConsole("canShowCancelBtnnn", canShowCancelBtn);
  return (
    <>
      <MultipleLeadAssign
        selected={assignableRecord?._id ? [assignableRecord._id] : []}
        visible={showAssignModal && canReassignRecord}
        type={assignmentType}
        userId={user?._id}
        role={user?.role}
        hasPersonal={(detail?.self ?? details?.self) === true}
        hasDealBooked={(detail?.status ?? details?.status) === "deal_booked"}
        onClose={() => setShowAssignModal(false)}
        onAssigned={(message) => toast.success(message)}
      />
      {activeTab === 1 && (
        <Container>
          <CustomModelMessage
            isVisible={isVisible}
            setIsVisible={setIsVisible}
            message={message}
            onClose={() => {
              setIsVisible(false);
              setMessage(null);
            }}
          />
          <Header
            title={
              (selectLeadType ?? detail?.type ?? details?.type) ===
              "calling_data"
                ? "Calling Data Info"
                : "Lead Details"
            }
            onBack={handleLeadDetailsBack}
            rightSide={
              <>
                {isLeadEdit && canEditLead && (
                  <TouchableOpacity
                    onPress={() => navigate(routeLead.AddLeads, { detail })}
                    style={{ ...headerIconWrapperStyle }}
                  >
                    <Feather name="edit-2" size={18} color="#fff" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setShowActionsMenu(!showActionsMenu)}
                  style={{ ...headerIconWrapperStyle }}
                >
                  <Feather name="more-vertical" size={18} color="#fff" />
                </TouchableOpacity>
              </>
            }
          />
          <TabButton activeTab={activeTab} setActiveTab={setActiveTab} />
          {Array.isArray(detail?.folders) && detail.folders.length > 0 && (
            <View style={styles.folderSection}>
              <CustomText style={styles.folderSectionTitle}>Folders</CustomText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.folderScrollContent}
              >
                {detail.folders.map((folder: any) => {
                  const folderColor = folder?.color || "#2E67BE";
                  const folderName =
                    String(folder?.name || "Untitled folder").trim() ||
                    "Untitled folder";
                  return (
                    <View
                      key={folder?._id || folderName}
                      style={[
                        styles.folderChip,
                        { borderColor: `${folderColor}66` },
                      ]}
                    >
                      <View
                        style={[
                          styles.folderChipDot,
                          { backgroundColor: folderColor },
                        ]}
                      />
                      <CustomText
                        numberOfLines={1}
                        style={styles.folderChipText}
                      >
                        {folderName}
                      </CustomText>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}
          <LeadFoldersModal
            visible={showFolderModal}
            onClose={() => setShowFolderModal(false)}
            leadIds={detail?._id ? [detail._id] : []}
            onCompleted={() => refetchLeadDetail()}
          />

          {/* 🔥 Three Dot Action Modal */}
          {showActionsMenu && !showChangeStatusPopup && !FUTModal.visible && (
            <TouchableWithoutFeedback onPress={() => setShowActionsMenu(false)}>
              <View style={styles.actionsOverlay}>
                <TouchableWithoutFeedback>
                  <View style={styles.actionsModal}>
                    {user?._id !== detail?.assign?._id &&
                      user?.role !== roleEnum.agent && (
                        <TouchableOpacity
                          style={styles.actionItem}
                          onPress={() => {
                            setShowActionsMenu(false);
                            setShowNotiPopup(true);
                          }}
                        >
                          <CustomText style={styles.actionTextItem}>
                            Send Follow Up
                          </CustomText>
                        </TouchableOpacity>
                      )}
                    {user?._id === detail?.assign?._id && (
                      <TouchableOpacity
                        style={styles.actionItem}
                        onPress={handleConvertToMeeting}
                      >
                        <CustomText style={styles.actionTextItem}>
                          Convert to Meeting
                        </CustomText>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={styles.actionItem}
                      onPress={() => {
                        setShowActionsMenu(false);
                        setShowFolderModal(true);
                      }}
                    >
                      <CustomText style={styles.actionTextItem}>
                        Add to Folder
                      </CustomText>
                    </TouchableOpacity>

                    {/* Change Status */}
                    {isAdminOrAssigne && (
                      <TouchableOpacity
                        style={styles.actionItem}
                        onPress={() => {
                          setShowActionsMenu(false);
                          setTdForFUT({ date: null, time: null }); // reset
                          setIsStatusPopupFromCall(false);
                          setShowChangeStatusPopup(true);
                        }}
                      >
                        <CustomText style={styles.actionTextItem}>
                          Change Status
                        </CustomText>
                      </TouchableOpacity>
                    )}
                    {canReassignRecord && (
                      <TouchableOpacity
                        style={styles.actionItem}
                        onPress={() => {
                          setShowActionsMenu(false);
                          setShowAssignModal(true);
                        }}
                      >
                        <CustomText style={styles.actionTextItem}>
                          {assignmentType === "calling_data"
                            ? "Assign Calling Data"
                            : "Assign Lead"}
                        </CustomText>
                      </TouchableOpacity>
                    )}
                  </View>
                </TouchableWithoutFeedback>
              </View>
            </TouchableWithoutFeedback>
          )}

          {/* <----------- Send follow up notification popup ---------------> */}
          <ModalWithBlur
            visible={showNotiPopup}
            onClose={() => setShowNotiPopup(false)}
          >
            <View style={styles.modalContent}>
              <CustomText style={styles.title}>
                Send follow up notification
              </CustomText>
              {/* <TouchableOpacity
                style={{
                  position: "absolute",
                  top: 0,
                  right: 6,
                  marginTop: 0,
                }}
                onPress={() => {
                  setShowNotiPopup(false);
                  // hitCreateCallLog();
                }}
              >
                <AntDesign name="close" size={22} color={color.mainTxtColor} />
              </TouchableOpacity> */}
              <CustomText style={styles.label}>Message</CustomText>
              <TextInput
                style={styles.input}
                multiline
                numberOfLines={4}
                value={notiMsg}
                onChangeText={setNotiMsg}
                placeholderTextColor={color.strokeColor}
                placeholder="Enter your message"
              />

              <TouchableOpacity
                style={styles.button}
                onPress={handleSubmit}
                disabled={isNotificationLoading}
              >
                {isNotificationLoading ? (
                  <ActivityIndicator color={"white"} />
                ) : (
                  <CustomText style={styles.buttonText}>Submit</CustomText>
                )}
              </TouchableOpacity>
            </View>
          </ModalWithBlur>

          {/* <---------------- Change Status popup -------------> */}
          {callModalReady && showChangeStatusPopup && (
            <ModalWithBlur
              visible={showChangeStatusPopup}
              overlay={<AppToastHost ref={statusToastHost} />}
              onClose={
                statusLoading ||
                postCallStatusRequired ||
                (isStatusPopupFromCall && !canShowCancelBtn)
                  ? undefined
                  : () => {
                      setShowChangeStatusPopup(false);
                      if (callMeta?.initiatedAt && callMeta?.finishedAt) {
                        void hitCreateCallLog(
                          statusSaveProgress.current.statusSaved
                            ? statusSaveProgress.current.status
                            : undefined,
                        );
                      }
                      FUTModal.closeModal();
                    }
              }
              minHeight={"55%"}
              scrollableContent
            >
              <ScrollView
                style={{ flexShrink: 1 }}
                contentContainerStyle={styles.modalContent}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                pointerEvents={statusLoading ? "none" : "auto"}
              >
                <CustomText style={styles.title}>Change Status</CustomText>
                {postCallStatusRequired && (
                  <CustomText style={{ color: "#475569", marginBottom: 12 }}>
                    Select and save a status to finish logging this call.
                  </CustomText>
                )}

                {/* <TouchableOpacity
                style={{
                  position: "absolute",
                  top: 0,
                  right: -16,
                  marginTop: 4,
                }}
                onPress={() => {
                  setShowChangeStatusPopup(false);
                  hitCreateCallLog();
                }}
              >
                <AntDesign name="close" size={22} color={color.mainTxtColor} />
              </TouchableOpacity> */}

                <LeadStatusDropdown
                  arrOfObj={filteredLeadStatus}
                  initialValue={fields?.status}
                  onChange={(v) => onChange("status", v)}
                  dropdownStyle={{ height: 45 }}
                  disabledItems={["claimed", "assign", "re_assigned"]}
                />
                {!!fields?.status && fields?.status !== "claimed" && (
                  <>
                    <View style={{ marginTop: 15 }}>
                      <CustomText style={styles.label}>
                        Follow Up Time{" "}
                        {requiresStatusFollowUp && (
                            <CustomText style={{ color: "red" }}> *</CustomText>
                          )}
                      </CustomText>

                      <TouchableOpacity
                        onPress={() => {
                          FUTModal.openModal();
                        }}
                        style={{
                          borderWidth: 1,
                          borderColor: color.borderColor,
                          borderRadius: 12,
                          padding: 12,
                          marginTop: 6,
                        }}
                      >
                        <CustomText style={{ color: color.mainTxtColor }}>
                          {tdForFUT?.date && tdForFUT?.time
                            ? formatDateTime(tdForFUT.date, tdForFUT.time)
                            : "Select Date & Time"}
                        </CustomText>
                      </TouchableOpacity>
                    </View>
                    <CustomInput
                      label={
                        <>
                          Notes
                          {requiresStatusNote && (
                              <CustomText style={{ color: "red" }}>
                                {" "}
                                *
                              </CustomText>
                            )}
                        </>
                      }
                      value={formik.values.note}
                      onChangeText={formik.handleChange("note")}
                      errors={formik.touched.note && formik.errors.note}
                      onBlur={formik.handleBlur("note")}
                      placeholder="Add note"
                      multiline
                      numberOfLines={3}
                      marginBottom={10}
                      // inputContainerStyle={{
                      //   // height: 160,
                      //   backgroundColor: "red",
                      //   alignSelf: "flex-start",
                      // }}
                      containerStyle={{ marginTop: 8 }}
                      inputStyle={{ height: 140 }}
                    />
                    <CustomModal
                      visible={FUTModal.visible}
                      onClose={FUTModal.closeModal}
                      hasBackdrop
                    >
                      <View
                        style={{
                          backgroundColor: "white",
                          padding: 20,
                          borderRadius: 10,
                        }}
                      >
                        <MainTitle title="Select Date and Time" />
                        <View style={{ height: 15 }} />
                        <DatePickerExpo
                          title="Date"
                          minimumDate={new Date()}
                          boxContainerStyle={{ marginBottom: 15 }}
                          onSelect={(v) => {
                            setTdForFUT((prev) => ({
                              ...prev,
                              date: v || null,
                            }));
                          }}
                          initialValue={tdForFUT.date}
                        />
                        <DatePickerExpo
                          key={timePickerKey}
                          title="Time"
                          mode="time"
                          minuteInterval={5} // 👈 ADD THIS (00,05,10...)
                          minimumDate={
                            moment(tdForFUT.date).isSame(new Date(), "day")
                              ? new Date() // 👈 SAME DAY → past time block
                              : undefined
                          }
                          boxContainerStyle={{ marginBottom: 20 }}
                          onSelect={(v) => {
                            setTdForFUT((prev) => ({
                              ...prev,
                              time: v ? roundToNext5Min(new Date(v)) : null,
                            }));
                          }}
                          initialValue={tdForFUT.time}
                        />

                        <CustomBtn
                          title="Submit"
                          containerStyle={{
                            marginBottom: 20,
                            marginTop: 20,
                            // width: 100,
                            // alignSelf: "center",
                          }}
                          onPress={() => {
                            FUTModal.closeModal(); // ✅ only close modal, no API call
                          }}
                          isLoading={isLoading}
                          textStyle={{ fontSize: 14 }}
                          disabled={isFUTSubmitDisabled}
                        />
                      </View>
                    </CustomModal>
                  </>
                )}

                <TouchableOpacity
                  style={[
                    styles.button,
                    {
                      marginTop: 20,
                      backgroundColor: isSubmitDisabled
                        ? color.primaryFade
                        : color.mainTxtColor,
                    },
                  ]}
                  onPress={handleChangeStatusSubmit}
                  disabled={statusLoading || isSubmitDisabled}
                >
                  {statusLoading ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <CustomText
                      style={[
                        styles.buttonText,
                        {
                          color: isSubmitDisabled
                            ? color.mainTxtColorFade
                            : color.white,
                        },
                      ]}
                    >
                      Submit
                    </CustomText>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </ModalWithBlur>
          )}

          <ScrollView
            style={{
              paddingHorizontal: 12,
              paddingVertical: 20,
            }}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => refetchLeadDetail({ cancelRefetch: false })}
              />
            }
          >
            <View style={{ paddingBottom: 150 }}>
              {/* -------------------- CARD 1 -------------------- */}
              {detail && (
                <View
                  style={[
                    styles.card,
                    detail?.isDuplicate && styles.duplicateCard,
                  ]}
                >
                  {/* Top Section */}
                  <View style={styles.topRow}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {getInitials(detail?.clientName || "")}
                      </Text>
                    </View>

                    <View style={{ flex: 1, maxWidth: "70%" }}>
                      <Text style={styles.name}>
                        {detail?.clientName || "N/A"}
                      </Text>

                      {!!detail?.isDuplicate && (
                        <View style={styles.detailDuplicateBadge}>
                          <Feather name="copy" size={12} color="#FACC15" />

                          <Text style={styles.detailDuplicateText}>
                            Duplicate Lead
                          </Text>
                        </View>
                      )}

                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          marginBottom: 4,
                        }}
                      >
                        {!!detail?.source && (
                          <Text style={styles.subText}>
                            {detail?.source} {`•`}
                          </Text>
                        )}
                        {!!detail?.name && (
                          <Text style={[styles.subText, { fontSize: 13 }]}>
                            {truncateString(detail?.name, 32)}
                          </Text>
                        )}
                      </View>
                      {detail && (
                        <TouchableOpacity
                          style={styles.statusBadge}
                          onPress={() => setShowChangeStatusPopup(true)}
                          disabled={["assign", "new", "re_assigned"].includes(
                            detail?.status,
                          )}
                        >
                          <Text
                            style={[
                              styles.statusText,
                              {
                                color: [
                                  "assign",
                                  "new",
                                  "re_assigned",
                                ].includes(detail?.status)
                                  ? color.mainTxtColorFade
                                  : "#2E67BE",
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {statusObj[detail?.status]}
                          </Text>
                          {!["assign", "new", "re_assigned"].includes(
                            detail?.status,
                          ) && (
                            <MaterialIcons
                              name="change-circle"
                              size={20}
                              color={color.mainTxtColor}
                            />
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
                    {/* <TouchableOpacity
                    style={{
                      ...headerIconWrapperStyle,
                      backgroundColor: `${color.mainTxtColor}10`,
                      position: "absolute",
                      top: 0,
                      right: 0,
                    }}
                    onPress={() => setShowChangeStatusPopup(true)}
                  >
                    <MaterialIcons
                      name="change-circle"
                      size={24}
                      color={color.mainTxtColor}
                    />
                  </TouchableOpacity> */}
                  </View>
                  {(detail?.status === "assign" ||
                    detail?.status === "re_assigned" ||
                    detail?.status === "new") && (
                    <TouchableOpacity
                      style={{
                        backgroundColor: color.mainTxtColor,
                        justifyContent: "center",
                        alignItems: "center",
                        paddingVertical: 12,
                        borderRadius: 12,
                        marginTop: 8,
                      }}
                      onPress={() => handleChangeStatusToClaim(detail?._id)}
                    >
                      <CustomText
                        style={{
                          color: "#fff",
                          fontSize: 16,
                          fontWeight: "600",
                        }}
                      >
                        Claim Lead
                      </CustomText>
                    </TouchableOpacity>
                  )}
                  {/* Action Buttons */}
                  {!["assign", "new", "re_assigned"].includes(
                    detail?.status,
                  ) && (
                    <View style={styles.actionRow}>
                      {detail?.clientMobile && (
                        <ActionButton
                          label="Call"
                          icon="phone-call"
                          onPress={() => navToCall()}
                        />
                      )}

                      {detail?.whatsapp && (
                        <ActionButton
                          label="WhatsApp"
                          icon="message-circle"
                          onPress={() => openWhatsApp(detail?.whatsapp)}
                        />
                      )}

                      {detail?.clientEmail && (
                        <ActionButton
                          label="Email"
                          icon="mail"
                          onPress={() => openMail(detail?.clientEmail)}
                        />
                      )}

                      {detail?.clientMobile && (
                        <ActionButton
                          label="SMS"
                          icon="message-square"
                          onPress={() =>
                            Linking.openURL(`sms:${detail?.clientMobile}`)
                          }
                        />
                      )}
                    </View>
                  )}

                  {detail?.clientMobile && canShowContactDetails && (
                    <View style={styles.divider} />
                  )}

                  {/* Mobile */}
                  {detail?.clientMobile && canShowContactDetails && (
                    <View style={styles.infoRow}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                        }}
                      >
                        <Feather name="phone" size={18} color="#7A869A" />
                        <View style={{ marginLeft: 12 }}>
                          <Text style={styles.label}>MOBILE</Text>
                          <Text style={styles.value}>
                            {detail?.clientMobile}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={{
                          backgroundColor: "#9b9b9b18",
                          paddingHorizontal: 6,
                          paddingVertical: 4,
                          borderRadius: 6,
                        }}
                        onPress={() => handleCopy(detail?.clientMobile)}
                      >
                        <Feather name="copy" size={16} color={"#9b9b9b"} />
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Email */}
                  {detail?.clientEmail && canShowContactDetails && (
                    <View style={styles.infoRow}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                        }}
                      >
                        <Feather name="mail" size={18} color="#7A869A" />
                        <View style={{ marginLeft: 12 }}>
                          <Text style={styles.label}>EMAIL</Text>
                          <Text style={styles.value}>
                            {detail?.clientEmail}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={{
                          backgroundColor: "#9b9b9b18",
                          paddingHorizontal: 6,
                          paddingVertical: 4,
                          borderRadius: 6,
                        }}
                        onPress={() => handleCopy(detail?.clientEmail)}
                      >
                        <Feather name="copy" size={16} color={"#9b9b9b"} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              {/* -------------------- CARD 2 -------------------- */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Assignment Info</Text>
                <View style={styles.divider} />

                <AssignmentRow
                  icon="user"
                  label="Assigned To"
                  value={[detail?.assign?.name, detail?.assign?.lastName]
                    .filter(Boolean)
                    .join(" ")}
                />
                <AssignmentRow
                  icon="user"
                  label="Assigned By"
                  value={
                    [
                      detail?.latestAssignment?.assignedBy?.name,
                      detail?.latestAssignment?.assignedBy?.lastName,
                    ]
                      .filter(Boolean)
                      .join(" ") || "-"
                  }
                />
                <AssignmentRow
                  icon="calendar"
                  label="Assigned On"
                  value={formatDate(detail?.assignedAt, "dd/mm/yyyy hh:MM")}
                />
                <AssignmentRow
                  icon="briefcase"
                  label="Role"
                  value={formatRoleName(detail?.assign?.role)}
                />
                <AssignmentRow
                  icon="clock"
                  label="Reminder"
                  value={
                    detail?.reminder?.reminderTime
                      ? `${formatDate(
                          detail?.reminder?.reminderTime,
                          "dd/mm/yyyy hh:MM",
                        )} (${detail?.reminder?.status
                          ?.replace(/_/g, " ")
                          ?.replace(/\b\w/g, (c) => c.toUpperCase())})`
                      : "-"
                  }
                />
              </View>

              {enquiries.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Enquiry History</Text>
                  <View style={styles.divider} />
                  {enquiries.map((enquiry, index) => (
                    <View key={enquiry._id ?? index} style={styles.enquiryRow}>
                      <View style={styles.enquiryHeader}>
                        <Text style={styles.enquiryProject}>
                          {enquiry.projectName?.trim() ||
                            "Project not recorded"}
                        </Text>
                        <Text
                          style={[styles.questionDateText, styles.enquiryDate]}
                        >
                          {enquiry.createdAt &&
                          moment(enquiry.createdAt).isValid()
                            ? moment(enquiry.createdAt).format(
                                "DD MMM YYYY, hh:mm A",
                              )
                            : "Date not recorded"}
                        </Text>
                      </View>
                      <Text style={styles.enquirySource}>
                        {enquiry.source?.trim() || "Source not recorded"}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {additionalQuestionsData?.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Additional Questions</Text>
                  <View style={styles.divider} />
                  {additionalQuestionsData?.map(
                    (item: any, parentIndex: number) => (
                      <View
                        key={parentIndex}
                        style={[
                          styles.questionGroupCard,
                          // {
                          //   borderBottomColor: "#000",
                          //   borderBottomWidth:
                          //     parentIndex ===
                          //     additionalQuestionsData?.length - 1
                          //       ? 0
                          //       : 1,
                          // },
                        ]}
                      >
                        <View style={styles.questionGroupHeading}>
                          <Text style={styles.questionProjectTitle}>
                            {parentIndex + 1}.{" "}
                            {getSubmissionProject(detail, item)}
                          </Text>
                          {!!(
                            item?.submittedAt ||
                            item?.createdAt ||
                            detail?.createdAt
                          ) && (
                            <Text style={styles.questionDateText}>
                              {moment(
                                item?.submittedAt ||
                                  item?.createdAt ||
                                  detail?.createdAt,
                              ).format("DD MMM YYYY, hh:mm A")}
                            </Text>
                          )}
                        </View>
                        {(Array.isArray(item?.questions)
                          ? item.questions.map((q) => [
                              q?.label || q?.key,
                              q?.answer,
                            ])
                          : Object.entries(item?.questions || {})
                        )?.map(([key, value]: any, index: number) => {
                          return (
                            <View
                              key={`${parentIndex}-${index}`}
                              style={[
                                styles.compactQaRow,
                                { paddingTop: index === 0 ? 4 : 0 },
                                index ===
                                  Object.entries(item?.questions || {})
                                    ?.length -
                                    1 && {
                                  borderBottomWidth: 0,
                                  paddingBottom: 0,
                                  marginBottom: 0,
                                },
                              ]}
                            >
                              <Text style={styles.questionLabel}>
                                Q.{" "}
                                <Text style={styles.compactQuestion}>
                                  {String(key).charAt(0).toUpperCase() +
                                    String(key).slice(1)}
                                </Text>
                              </Text>

                              <Text style={styles.answerLabel}>
                                A.{" "}
                                <Text style={styles.compactAnswer}>
                                  {(typeof value === "string"
                                    ? value
                                        .replace(/_/g, " ")
                                        .replace(/\s+/g, " ")
                                        .trim()
                                    : value !== undefined &&
                                        value !== null &&
                                        typeof value !== "object"
                                      ? String(value)
                                      : "N/A"
                                  )
                                    .charAt(0)
                                    .toUpperCase() +
                                    (typeof value === "string"
                                      ? value
                                          .replace(/_/g, " ")
                                          .replace(/\s+/g, " ")
                                          .trim()
                                      : value !== undefined &&
                                          value !== null &&
                                          typeof value !== "object"
                                        ? String(value)
                                        : "N/A"
                                    ).slice(1)}
                                </Text>
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    ),
                  )}
                </View>
              )}

              {/* -------------------- CARD 3 : Activity Summary -------------------- */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Activity Summary</Text>

                <View style={styles.divider} />

                {/* Last Activity */}
                <AssignmentRow
                  icon="clock"
                  label="Last Activity"
                  value={
                    lastActivityTime
                      ? moment(lastActivityTime).fromNow()
                      : "N/A"
                  }
                />

                {/* Total Calls */}
                <AssignmentRow
                  icon="phone"
                  label="Total Calls"
                  value={totalCalls}
                />

                {/* Status Changes */}
                <AssignmentRow
                  icon="refresh-cw"
                  label="Status Updates"
                  value={totalStatusChanges}
                />

                {/* Notes */}
                <AssignmentRow
                  icon="file-text"
                  label="Notes"
                  value={totalNotes}
                />
              </View>
            </View>
          </ScrollView>
        </Container>
      )}

      {/* {activeTab === 2 && (
        <LeadUserInfo
          selectLeadType={selectLeadType}
          leadId={detail?._id}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      )} */}

      {activeTab === 2 && (
        <Container style={{ flex: 1, position: "relative" }}>
          <Header
            title={
              selectLeadType === "calling_data"
                ? "Calling Data Info"
                : "Lead Details"
            }
            onBack={() => {
              if (from === "reminders") {
                navigation.navigate("Reminders", {
                  remindersActiveTab,
                });
              } else if (from === "callLogs" || from === "notifications") {
                navigation.goBack();
              } else {
                navigate(routeLead.allLead, {
                  tabType: selectLeadType ?? detail?.type ?? details?.type,
                });
              }
            }}
          />
          <TabButton activeTab={activeTab} setActiveTab={setActiveTab} />

          <ScrollView
            style={{ padding: 16, flex: 1 }}
            contentContainerStyle={{ paddingBottom: 100 }}
            refreshControl={
              <RefreshControl
                refreshing={
                  isRefetching &&
                  !notesHistory.isPending &&
                  !notesHistory.isFetchingNextPage
                }
                onRefresh={() => refetchLeadDetail({ cancelRefetch: false })}
              />
            }
          >
            {((!notesHistory.isPending && !notesHistory.isError) ||
              noteItems.length > 0) && (
              <NotesCard
                focusNoteId={followupNoteId}
                noteArr={noteItems}
                onEdit={(v) => {
                  setNoteUpdate(v);
                  modalNote.openModal();
                }}
                onDelete={(i) => {
                  myConsole("iddd", i);
                  deleteNotes(i);
                }}
                isLoadingDelete={isLoadingDelete}
              />
            )}
            {renderNotesFooter()}
          </ScrollView>
          <TouchableOpacity
            onPress={() => {
              setNoteUpdate(null);
              modalNote.openModal();
            }}
            style={{
              position: "absolute",
              bottom: 140,
              right: 20,
              height: 42,
              width: 42,
              borderRadius: 21,
              backgroundColor: color.mainTxtColor,
              justifyContent: "center",
              alignItems: "center",
              ...shadowPrimaryColor,
            }}
          >
            <Feather name="plus" size={20} color="#fff" />
          </TouchableOpacity>
        </Container>
      )}

      {/* {activeTab === 3 && (
        <LeadLogsInfo
          selectLeadType={selectLeadType}
          leadId={detail?._id}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      )} */}
      {activeTab === 3 && (
        <MeetingInfo
          selectLeadType={selectLeadType}
          leadId={params?.item?._id}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onBackPress={() => {
            if (from === "reminders") {
              navigation.navigate("Reminders", {
                remindersActiveTab,
              });
            } else if (from === "callLogs" || from === "notifications") {
              navigation.goBack();
            } else {
              navigate(routeLead.allLead, {
                tabType: selectLeadType ?? detail?.type ?? details?.type,
              });
            }
          }}
        />
      )}

      {activeTab === 4 && (
        <Container>
          <Header title="Lead Details" onBack={handleLeadDetailsBack} />
          <TabButton activeTab={activeTab} setActiveTab={setActiveTab} />
          <LeadFollowups
            key={`${user?._id}:${detail?._id || details?._id}`}
            leadId={detail?._id || details?._id}
            type={selectLeadType}
            onOpenUser={
              user?.role === roleEnum.sup_admin ||
              user?.role === roleEnum.sub_admin
                ? (userId) =>
                    navigate(routeUser.UserDetailHRMAgent, {
                      item: { _id: userId },
                    })
                : undefined
            }
            onOpen={async (target) => {
              if (target.type === "note") {
                const response = await axiosInstance.get(
                  `${collectionApi(selectLeadType)}/${detail?._id || details?._id}/history/notes`,
                  { params: { entryId: target.id } },
                );
                const note = response.data?.data?.find(
                  (item: any) => String(item._id) === target.id,
                );
                if (!note) throw new Error("Note is no longer available");
                setFocusedNote(note);
                await refetchLeadDetail();
                setFollowupNoteId(target.id);
                setActiveTab(2);
              } else if (target.type === "meeting") {
                navigate(routeMeeting.MeetingsNavigator, {
                  screen: routeMeeting.MeetingDetails,
                  params: { item: { _id: target.id }, entryId: target.entryId },
                });
              }
            }}
          />
        </Container>
      )}

      {isAdminOrAssigne && (
        <AddNote
          modal={modalNote}
          leadID={detail?._id}
          refetch={refetchLeadDetail}
          notesId={noteUpdate?.notesId}
          remark={noteUpdate?.note}
        />
      )}
      <CelebrationModal
        visible={showCelebration && callModalReady}
        status={celebrationStatus}
        onCreateMeeting={handleCelebrationCreateMeeting}
        onClose={() => setShowCelebration(false)}
      />

      <Modal
        visible={showDurationEditor && callModalReady}
        transparent
        animationType="fade"
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 30,
          }}
        >
          <View
            style={{
              backgroundColor: "#fff",
              borderRadius: 16,
              padding: 20,
              width: "100%",
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: "#0F172A",
                marginBottom: 6,
              }}
            >
              Confirm Call Duration
            </Text>

            {(detail?.clientName || detail?.clientMobile) && (
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: color.mainTxtColor,
                  marginBottom: 8,
                }}
              >
                {`Name: ${detail?.clientName || "N/A"}\nMobile: ${detail?.clientMobile || "N/A"}`}
              </Text>
            )}

            {!!pendingResumeRef.current?.initiatedAt && (
              <Text style={{ fontSize: 13, color: "#64748B", marginBottom: 8 }}>
                {`Call initiated: ${formatCallInitiatedAt(
                  pendingResumeRef.current.initiatedAt,
                )}`}
              </Text>
            )}

            <Text style={{ fontSize: 13, color: "#64748B", marginBottom: 16 }}>
              We couldn't accurately track this call's duration. Please enter it
              manually.
            </Text>

            <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
              {maxAllowedMinutes > 60 && (
                <View style={{ flex: 1 }}>
                  <Text
                    style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}
                  >
                    Hours
                  </Text>
                  <TextInput
                    value={editHours}
                    onChangeText={(v) => {
                      const num = parseInt(v || "0", 10);
                      if (num <= Math.floor(maxAllowedMinutes / 60)) {
                        setEditHours(v);
                      }
                    }}
                    keyboardType="number-pad"
                    placeholder="0"
                    style={{
                      borderWidth: 1,
                      borderColor: "#E2E8F0",
                      borderRadius: 10,
                      padding: 10,
                      fontSize: 16,
                    }}
                  />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}
                >
                  Minutes
                </Text>
                <TextInput
                  value={editMinutes}
                  onChangeText={(v) => {
                    const num = parseInt(v || "0", 10);
                    const hours =
                      maxAllowedMinutes > 60
                        ? parseInt(editHours || "0", 10)
                        : 0;
                    const maxMinutes =
                      maxAllowedMinutes > 60 &&
                      hours >= Math.floor(maxAllowedMinutes / 60)
                        ? maxAllowedMinutes % 60
                        : maxAllowedMinutes > 60
                          ? 59
                          : maxAllowedMinutes;
                    if (num <= maxMinutes) setEditMinutes(v);
                  }}
                  keyboardType="number-pad"
                  placeholder="0"
                  style={{
                    borderWidth: 1,
                    borderColor: "#E2E8F0",
                    borderRadius: 10,
                    padding: 10,
                    fontSize: 16,
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}
                >
                  Seconds
                </Text>
                <TextInput
                  value={editSeconds}
                  onChangeText={(v) => {
                    const num = parseInt(v || "0", 10);
                    const hours =
                      maxAllowedMinutes > 60
                        ? parseInt(editHours || "0", 10)
                        : 0;
                    const mins = parseInt(editMinutes || "0", 10);
                    const totalMinutes = hours * 60 + mins;
                    const secMax =
                      totalMinutes >= maxAllowedMinutes
                        ? maxAllowedSeconds
                        : 59;
                    if (num <= secMax) setEditSeconds(v);
                  }}
                  keyboardType="number-pad"
                  placeholder="0"
                  style={{
                    borderWidth: 1,
                    borderColor: "#E2E8F0",
                    borderRadius: 10,
                    padding: 10,
                    fontSize: 16,
                  }}
                />
              </View>
            </View>

            <CustomBtn title="Confirm" onPress={confirmEditedDuration} />
          </View>
        </View>
      </Modal>
    </>
  );
};

export default LeadsDetails;

const styles = StyleSheet.create({
  modalContent: {
    backgroundColor: "white",
    width: "100%",
    paddingBottom: Platform.OS === "ios" ? 30 : 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: color.mainTxtColor,
  },
  input: {
    borderWidth: 1,
    borderColor: color.borderColor,
    color: color.mainTxtColor,
    borderRadius: 12,
    padding: 10,
    height: 100,
    textAlignVertical: "top",
    marginBottom: 20,
  },
  button: {
    backgroundColor: color.saffronMango,
    paddingVertical: 12,
    marginBottom: 20,
    borderRadius: 14,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },

  container: {
    padding: 20,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 5,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#E8EEF7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },

  avatarText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E67BE",
  },

  name: {
    fontSize: 22,
    fontWeight: "700",
    color: "#2E67BE",
  },

  subText: {
    fontSize: 14,
    color: "#6B778C",
  },

  statusBadge: {
    backgroundColor: "#E6EEF9",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: color.mainTxtColor,
    marginRight: 8,
  },

  statusText: {
    color: "#2E67BE",
    fontWeight: "600",
    fontSize: 13,
  },

  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 6,
  },

  actionBox: {
    alignItems: "center",
    width: "23%",
  },

  actionIcon: {
    width: 55,
    height: 55,
    borderRadius: 16,
    backgroundColor: "#F0F4FA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },

  actionText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2E67BE",
  },

  divider: {
    height: 1,
    backgroundColor: "#E6EAF0",
    marginVertical: 12,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    justifyContent: "space-between",
  },

  label: {
    fontSize: 14,
    color: color.mainTxtColor,
    fontWeight: "600",
    marginBottom: 6,
    marginLeft: 4,
  },

  value: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2F3A4A",
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#2E67BE",
  },

  assignmentRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 12,
  },

  assignmentLabel: {
    flex: 1,
    marginLeft: 12,
    color: "#6B778C",
    fontSize: 15,
  },

  assignmentValue: {
    fontWeight: "600",
    fontSize: 16,
    color: "#2F3A4A",
  },

  folderSection: {
    paddingTop: 10,
    paddingBottom: 8,
  },

  folderSectionTitle: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "700",
    paddingHorizontal: 16,
    marginBottom: 7,
  },

  folderScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },

  folderChip: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: 190,
    borderWidth: 1,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 7,
  },

  folderChipDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },

  folderChipText: {
    flexShrink: 1,
    color: "#1E293B",
    fontSize: 13,
    fontWeight: "700",
  },

  actionsOverlay: {
    position: "absolute",
    top: 90, // adjust if needed
    right: 20,
    left: 0,
    bottom: 0,
    zIndex: 999,
  },

  actionsModal: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 200,
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },

  actionItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },

  actionTextItem: {
    fontSize: 15,
    color: color.mainTxtColor,
  },
  compactQaRow: {
    // paddingBottom: 2,
    // paddingTop: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF2F6",
  },

  enquiryRow: {
    gap: 4,
    paddingVertical: 10,
  },
  enquiryHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  enquiryProject: {
    flex: 1,
    color: "#2F3A4A",
    fontSize: 15,
    fontWeight: "600",
  },
  enquirySource: {
    color: "#475569",
    fontSize: 13,
  },
  enquiryDate: {
    flexShrink: 0,
    alignSelf: "flex-start",
    textAlign: "right",
    paddingTop: 2,
  },

  questionGroupCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 8,
    // borderWidth: 1,
    // borderColor: "#E9EEF5",
  },

  questionGroupHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginBottom: 8,
  },
  questionProjectTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#1E3A5F",
  },

  questionDateText: {
    color: "#2E67BE",
    fontWeight: "700",
    fontSize: 12,
    maxWidth: "48%",
    textAlign: "right",
  },

  duplicateCard: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1.2,
    borderColor: "#FACC15",
  },

  detailDuplicateBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FACC15",
    borderRadius: 30,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
    gap: 5,
    marginBottom: 6,
  },

  detailDuplicateText: {
    color: "#FACC15",
    fontSize: 12,
    fontWeight: "700",
  },

  questionLabel: {
    fontSize: 14,
    color: color.mainTxtColor,
    fontWeight: "700",
    // marginBottom: 2,
    lineHeight: 22,
  },

  answerLabel: {
    fontSize: 14,
    color: "#16A34A",
    fontWeight: "700",
    lineHeight: 22,
  },

  compactQuestion: {
    fontSize: 14,

    color: "#334155",
    fontWeight: "500",
    lineHeight: 22,
  },

  compactAnswer: {
    fontSize: 14,

    color: "#64748B",
    fontWeight: "500",
    lineHeight: 22,
  },
});
