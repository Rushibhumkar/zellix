import React, { useEffect, useRef, useState } from "react";
import CustomText from "../../myComponents/CustomText/CustomText";
import { useGetUserPermission } from "../../services/rootApi/permissionApi";
import {
  canDelegateCrmCreate,
  crmCollectionType,
  hasCrmCreatePermission,
  isCrmCreateAdmin,
} from "../../utils/crmLeadCreate";
import Header from "../../components/Header";
import Container from "../../myComponents/Container/Container";
import AddSingleLead from "./AddSingleLead";
import MainTitle from "../../myComponents/MainTitle/MainTitle";
import UpDownIcon from "../../assets/svg/UpDownIcon";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { useSelector } from "react-redux";
import { selectUser } from "../../redux/userSlice";
import { useRoute } from "@react-navigation/native";
import AddBulkLead from "./AddBulkLead";

const AddLeads = () => {
  const { user } = useSelector(selectUser);

  const { params } = useRoute();
  const scrollRef = useRef<ScrollView>(null);
  const scrollOffset = useRef(0);
  const formInputFocused = useRef(false);

  const revealFormInput = () => {
    requestAnimationFrame(() => {
      if (!formInputFocused.current) return;
      const input = TextInput.State.currentlyFocusedInput();
      const scroll = scrollRef.current;
      if (!input || !scroll) return;

      scroll.getNativeScrollRef()?.measureInWindow((_x, scrollY, _width, height) => {
        input.measureInWindow((_inputX, inputY, _inputWidth, inputHeight) => {
          if (!formInputFocused.current || TextInput.State.currentlyFocusedInput() !== input) return;
          const keyboardTop = Keyboard.metrics()?.screenY ?? Number.POSITIVE_INFINITY;
          const visibleBottom = Math.min(scrollY + height, keyboardTop);
          const overlap = inputY + inputHeight + 16 - visibleBottom;
          if (overlap > 0) {
            scroll.scrollTo({ y: Math.max(0, scrollOffset.current) + overlap, animated: true });
          }
        });
      });
    });
  };

  useEffect(() => {
    const subscription = Keyboard.addListener(
      "keyboardDidShow",
      revealFormInput,
    );
    return () => subscription.remove();
  }, []);

  const handleFormInputFocus = () => {
    formInputFocused.current = true;
    if (Keyboard.isVisible()) revealFormInput();
  };

  const handleFormInputBlur = () => {
    formInputFocused.current = false;
  };

  const data = params?.detail;
  const type = crmCollectionType(data?.type ?? params?.tabType);
  const { data: permission = {}, isPending: permissionLoading } =
    useGetUserPermission(user?._id);
  const canAdd =
    hasCrmCreatePermission(permission, type, "add", user?.role) &&
    (type !== "calling_data" ||
      hasCrmCreatePermission(permission, type, "sidebar", user?.role));
  const canDelegate = canDelegateCrmCreate(permission, type, user?.role);
  const showBulk =
    isCrmCreateAdmin(user?.role) && !data?._id && !params?.returnToMeeting;

  const [openLeadField, setOpenLeadField] = useState({
    bulk: false,
    single: !!data ? true : true,
  });

  const handleOpenField = (key) => {
    setOpenLeadField((prev) => {
      return { ...prev, [key]: !prev[key] };
    });
  };
  return (
    <>
      <Header
        title={
          !!data
            ? "Update Lead"
            : type === "calling_data"
              ? "Add Calling Data"
              : "Add Leads"
        }
      />

      <Container>
        {!data?._id && !canAdd ? (
          <CustomText style={{ padding: 20 }}>
            {permissionLoading
              ? "Checking access…"
              : "You do not have permission to add this record."}
          </CustomText>
        ) : (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <ScrollView
              ref={scrollRef}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 280 }}
              onScroll={(event) => {
                scrollOffset.current = event.nativeEvent.contentOffset.y;
              }}
              scrollEventThrottle={16}
            >
              <View
                style={{
                  padding: 20,
                }}
              >
                {showBulk && (
                  <>
                    <MainTitle
                      title={
                        type === "calling_data"
                          ? "Add Calling Data In Bulk"
                          : "Add Leads In Bulk"
                      }
                      icon={
                        <UpDownIcon
                          transform={[
                            { rotate: openLeadField.bulk ? "180deg" : "0deg" },
                          ]}
                        />
                      }
                      containerStyle={{
                        marginBottom: openLeadField.bulk ? 20 : 30,
                      }}
                      onPress={() => handleOpenField("bulk")}
                    />
                    {openLeadField.bulk && (
                      <View style={{ minHeight: 100 }}>
                        <AddBulkLead tabType={type} />
                      </View>
                    )}
                  </>
                )}

                <MainTitle
                  title={
                    type === "calling_data"
                      ? "Add Single Calling Data"
                      : "Add Single Lead"
                  }
                  icon={
                    <UpDownIcon
                      transform={[
                        { rotate: openLeadField.single ? "180deg" : "0deg" },
                      ]}
                    />
                  }
                  containerStyle={{ marginBottom: 20 }}
                  onPress={() => handleOpenField("single")}
                />
                {openLeadField.single && (
                  <AddSingleLead
                    data={data ?? null}
                    canDelegate={canDelegate}
                    tabType={type}
                    returnToMeeting={params?.returnToMeeting}
                    meetingDraft={params?.meetingDraft}
                    onFormInputFocus={handleFormInputFocus}
                    onFormInputBlur={handleFormInputBlur}
                  />
                )}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </Container>
    </>
  );
};

export default AddLeads;
