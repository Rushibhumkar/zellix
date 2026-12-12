import { Pressable, StyleSheet, TextInput, View } from "react-native";
import React, { useRef, useState } from "react";
import { Feather } from "@expo/vector-icons";
import CustomInput from "../../myComponents/CustomInput/CustomInput";
import { useFormik } from "formik";
import * as Yup from "yup";
import CustomBtn from "../../myComponents/CustomBtn/CustomBtn";
import DropdownRNE from "../../myComponents/DropdownRNE/DropdownRNE";
import {
  addLead,
  assigningUser,
  getHrLeadAssignOptions,
  updateLead,
} from "../../services/rootApi/leadApi";
import {
  createCallingData,
  updateCallingData,
} from "../../services/rootApi/callingDataApi";
import { useNavigation } from "@react-navigation/native";
import { selectUser } from "../../redux/userSlice";
import { useDispatch, useSelector } from "react-redux";
import {
  addSingleLeadSchema,
  addSingleLeadWithSrManagerSchema,
} from "../../utils/validation";
import MobileInput from "../../myComponents/MobileInput/MobileInput";
import CustomModelMessage from "../../myComponents/CustomModelMessage";
import { myConsole } from "../../hooks/useConsole";
import CustomText from "../../myComponents/CustomText/CustomText";
import { color } from "../../const/color";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeyCRM } from "../../utils/queryKeys";
import { useAppToast } from "../../components/AppToast";
import {
  crmCollectionType,
  crmCreateAssignees,
  isCrmCreateAdmin,
} from "../../utils/crmLeadCreate";
import { UserRole } from "../../utils/roles";
import LeadOwnershipSelect from "./component/LeadOwnershipSelect";

const MAX_QUESTIONS = 20;
const MAX_QUESTION_LENGTH = 200;
const MAX_ANSWER_LENGTH = 1000;

interface ManualQuestion {
  id: number;
  question: string;
  answer: string;
}

function isIncompleteQuestion({ question, answer }: ManualQuestion) {
  return Boolean(question.trim()) !== Boolean(answer.trim());
}

const AddSingleLead = ({
  data,
  tabType,
  canDelegate = false,
  returnToMeeting = false,
  meetingDraft,
  onFormInputFocus,
  onFormInputBlur,
}: any) => {
  const queryClient = useQueryClient();
  const toast = useAppToast();
  const dispatch = useDispatch();
  const { navigate, goBack } = useNavigation();
  const { user, allUsers } = useSelector(selectUser);
  const type = crmCollectionType(data?.type ?? tabType);
  const isAdmin = isCrmCreateAdmin(user?.role);
  const delegateOnCreate = !data?._id && canDelegate && !isAdmin;
  const isHr = user?.role === UserRole.hr;
  const canChooseOwnership =
    !data?._id && Boolean(user?.role) && user.role !== UserRole.agent;
  const [isLoading, setLoading] = useState(false);
  const [manualQuestions, setManualQuestions] = useState<ManualQuestion[]>([]);
  const nextQuestionId = useRef(0);
  const addQuestionDisabled =
    isLoading || manualQuestions.length >= MAX_QUESTIONS;

  const updateQuestion = (
    id: number,
    field: "question" | "answer",
    value: string,
  ) => {
    setManualQuestions((rows) =>
      rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
    );
  };
  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState(false);
  const [includePersonalLeads, setIncludePersonalLeads] = useState(false);
  const [includeDealBooked, setIncludeDealBooked] = useState(false);
  const protectedPersonal = !!data?._id && data?.self === true;
  const protectedDealBooked = !!data?._id && data?.status === "deal_booked";
  const canChangeAssignee =
    (!protectedPersonal || includePersonalLeads) &&
    (!protectedDealBooked || includeDealBooked);
  const showAssignee = (isAdmin && canChangeAssignee) || delegateOnCreate;

  const assignUsers = useQuery({
    queryKey: ["crmCreateAssignees", user?._id, user?.role, type, isHr],
    queryFn: async () =>
      isHr
        ? getHrLeadAssignOptions(type)
        : ((await assigningUser({}))?.data ?? []),
    enabled: delegateOnCreate && !!user?._id,
  });
  const assignees = crmCreateAssignees(
    delegateOnCreate ? assignUsers.data : allUsers,
    user?.role,
  );
  if (
    delegateOnCreate &&
    user?._id &&
    !assignees.some((option) => option.value === user._id)
  ) {
    assignees.unshift({
      value: user._id,
      label: [user.name, user.lastName].filter(Boolean).join(" ") || "Self",
    });
  }

  const {
    handleChange,
    handleBlur,
    handleSubmit,
    values,
    errors,
    touched,
    setFieldValue,
    setFieldTouched,
    submitCount,
  } = useFormik({
    validationSchema:
      isAdmin && canChangeAssignee
        ? addSingleLeadWithSrManagerSchema
        : addSingleLeadSchema,
    initialValues: {
      ownership: "personal",
      source: data?.source ?? "",
      name: data?.name ?? "",
      clientName: data?.clientName ?? "",
      clientMobile: data?.clientMobile ?? "",
      clientEmail: data?.clientEmail ?? "",
      type,
      whatsapp: String(data?.whatsapp ?? "").replace(
        /^(?:https?:\/\/)?wa\.me\//i,
        "",
      ),
      srManager:
        data?.assign?._id ??
        (typeof data?.assign === "string" ? data.assign : ""),
    },
    onSubmit: async (values) => {
      // myConsole("formik_values", values);
      // myConsole("formik_values", errors);
      const isUpdate = !!data?._id;
      if (!isUpdate && manualQuestions.some(isIncompleteQuestion)) return;
      const questions = isUpdate
        ? []
        : manualQuestions
            .map(({ question, answer }) => ({
              question: question.trim(),
              answer: answer.trim(),
            }))
            .filter(({ question, answer }) => question && answer);
      setLoading(true);
      try {
        const { whatsapp, srManager, ownership, ...restData } = values;
        const isCallingData = type === "calling_data";
        const assignee = isUpdate
          ? showAssignee
            ? srManager
            : undefined
          : isAdmin
            ? srManager
            : delegateOnCreate
              ? srManager || user?._id || ""
              : "";
        const assigningToOther =
          delegateOnCreate && !!assignee && assignee !== user?._id;
        if (
          !isUpdate &&
          assignee &&
          !assignees.some((option) => option.value === assignee)
        ) {
          toast.error("Select an eligible user to assign this record.");
          return;
        }
        const normalizedWhatsapp = String(whatsapp || "").trim();
        const mobile = String(restData.clientMobile || "").trim();
        const sendData = {
          ...restData,
          ...(questions.length > 0 && { manualQuestions: questions }),
          ...(canChooseOwnership && {
            self: !assigningToOther && ownership === "personal",
          }),
          type,
          source: restData.source.trim(),
          name: restData.name.trim(),
          clientName: restData.clientName.trim(),
          clientMobile: /-$/u.test(mobile) ? "" : mobile,
          clientEmail: restData.clientEmail.trim().toLowerCase(),
          whatsapp: normalizedWhatsapp
            ? `https://wa.me/${normalizedWhatsapp.replace(/\D/g, "")}`
            : "",
        };
        if (isUpdate) {
          let updateLeadRes = await (
            isCallingData ? updateCallingData : updateLead
          )(
            {
              id: data?._id,
              data: {
                data: sendData,
                ...(assignee && {
                  srManager: assignee,
                  assign: assignee,
                  includePersonalLeads: isAdmin && includePersonalLeads,
                  includeDealBooked: isAdmin && includeDealBooked,
                }),
              },
            },
            toast,
          );

          // setIsVisible(true);
          // setMessage("Updated Successfully");
          // await dispatch(getAllLeadFunc());
          queryClient.invalidateQueries({
            queryKey: [queryKeyCRM.getLeadDetailById, data?._id],
          });
          queryClient.invalidateQueries({
            queryKey: [queryKeyCRM.getLead],
          });
          toast.success(updateLeadRes);
          goBack();
        } else {
          let addLeadRes = await (isCallingData ? createCallingData : addLead)(
            {
              data: sendData,
              srManager: assignee,
              assign: assignee,
            },
            toast,
          );
          // setIsVisible(true);
          // setMessage("Lead saved successfully");
          // await dispatch(getAllLeadFunc());
          queryClient.invalidateQueries({
            queryKey: [queryKeyCRM.getLead],
          });
          if (addLeadRes?.merged && addLeadRes?._id) {
            void queryClient.invalidateQueries({
              queryKey: [queryKeyCRM.getLeadDetailById, addLeadRes._id],
            });
          }
          toast.success(
            addLeadRes?.message ||
              (isCallingData
                ? "Calling Data saved successfully"
                : "Lead saved successfully"),
          );
          queryClient.invalidateQueries({
            queryKey: [queryKeyCRM.getDashboardCount],
          });
          if (returnToMeeting && addLeadRes?._id) {
            queryClient.invalidateQueries({
              queryKey: [queryKeyCRM.getLeadInAddMeeting],
            });
            navigate("MeetingsNavigator", {
              screen: "AddMeeting",
              params: {
                meetingDraft,
                createdLead: {
                  _id: addLeadRes._id,
                  clientName: addLeadRes.clientName,
                  name: addLeadRes.name,
                },
              },
            });
          } else {
            navigate("allLead", { tabType: type });
          }
        }
      } catch (err) {
        const response = err?.response?.data ?? err;
        toast.error(
          response?.message ||
            (typeof response === "string"
              ? response
              : "Could not save this record."),
        );
      } finally {
        setLoading(false);
      }
    },
  });

  const assigningToOther =
    delegateOnCreate && !!values.srManager && values.srManager !== user?._id;

  return (
    <View>
      <CustomModelMessage
        isVisible={isVisible}
        setIsVisible={setIsVisible}
        message={message}
        onClose={() => {
          setIsVisible(false);
          setMessage(null);
        }}
      />
      <CustomInput
        label="Source"
        placeholder="Source"
        containerStyle={{ marginBottom: 15 }}
        onChangeText={handleChange("source")}
        value={values.source}
        onBlur={handleBlur("source")}
      />
      {errors.source && touched.source && (
        <CustomText style={styles.errorText}>{errors.source}</CustomText>
      )}
      <CustomInput
        label="Project (Optional)"
        placeholder="Project"
        containerStyle={{ marginBottom: 15 }}
        onChangeText={handleChange("name")}
        value={values?.name}
        onBlur={handleBlur("name")}
      />
      {errors.name && touched.name && (
        <CustomText style={styles.errorText}>{errors.name}</CustomText>
      )}
      <CustomInput
        label="Client Name"
        placeholder="Client Name"
        containerStyle={{ marginBottom: 15 }}
        onChangeText={handleChange("clientName")}
        value={values?.clientName}
        onBlur={handleBlur("clientName")}
      />
      {errors.clientName && touched.clientName && (
        <CustomText style={styles.errorText}>{errors.clientName}</CustomText>
      )}
      <CustomText
        style={{ fontSize: 16, fontWeight: 500, color: color.mainTxtColor }}
      >
        Client Mobile Number
      </CustomText>
      <MobileInput
        value={values.clientMobile}
        isCountryPicker={false}
        reportEmptyPhone
        onChange={(value) => setFieldValue("clientMobile", value)}
        onBlur={() => void setFieldTouched("clientMobile", true)}
      />

      {errors.clientMobile && touched.clientMobile && (
        <CustomText style={styles.errorText}>{errors.clientMobile}</CustomText>
      )}
      <CustomInput
        label="Client Email"
        placeholder="Client Email"
        containerStyle={{ marginBottom: 15 }}
        onChangeText={handleChange("clientEmail")}
        value={values?.clientEmail}
        onBlur={handleBlur("clientEmail")}
        props={{
          autoCapitalize: "none",
          autoCorrect: false,
        }}
      />
      {errors.clientEmail && touched.clientEmail && (
        <CustomText style={styles.errorText}>{errors.clientEmail}</CustomText>
      )}

      <CustomText
        fontSize={16}
        fontWeight="500"
        marginBottom={6}
        color={color.mainTxtColor}
      >
        WhatsApp number
        <CustomText
          fontSize={12}
          fontWeight="400"
          color={color.mainTxtColor}
        >{`  (with country code)`}</CustomText>
      </CustomText>
      <CustomInput
        label=""
        placeholder="eg: +9719878765789"
        containerStyle={{ marginBottom: 15 }}
        value={values?.whatsapp}
        onChangeText={handleChange("whatsapp")}
        onBlur={handleBlur("whatsapp")}
        props={{ keyboardType: "phone-pad" }}
      />

      {errors.whatsapp && touched.whatsapp && (
        <CustomText style={styles.errorText}>{errors.whatsapp}</CustomText>
      )}
      {submitCount > 0 && errors.contact && (
        <CustomText style={styles.contactErrorText}>
          {String(errors.contact)}
        </CustomText>
      )}

      <View>
        {isAdmin &&
          [
            {
              visible: protectedPersonal,
              checked: includePersonalLeads,
              setChecked: setIncludePersonalLeads,
              label: "Include personal lead",
            },
            {
              visible: protectedDealBooked,
              checked: includeDealBooked,
              setChecked: setIncludeDealBooked,
              label: "Include Deal Booked lead",
            },
          ]
            .filter((option) => option.visible)
            .map(({ checked, setChecked, label }) => (
              <Pressable
                key={label}
                accessibilityRole="checkbox"
                accessibilityState={{ checked, disabled: isLoading }}
                disabled={isLoading}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 15,
                }}
                onPress={() => {
                  if (checked) {
                    void setFieldValue(
                      "srManager",
                      data?.assign?._id ??
                        (typeof data?.assign === "string" ? data.assign : ""),
                    );
                  }
                  setChecked(!checked);
                }}
              >
                <Feather
                  name={checked ? "check-square" : "square"}
                  size={19}
                  color="#2459A8"
                />
                <CustomText style={{ color: "#0F172A" }}>{label}</CustomText>
              </Pressable>
            ))}
        {showAssignee && (
          <View>
            <DropdownRNE
              arrOfObj={assignees}
              keyValueShowInBox="label"
              keyValueGetOnSelect="value"
              label="Assign To"
              keepSearchAboveKeyboard
              containerStyle={{ marginBottom: 15 }}
              placeholder="Select User"
              onChange={(id) => setFieldValue("srManager", id)}
              initialValue={
                values.srManager || (delegateOnCreate ? user?._id : "")
              }
              isLoading={delegateOnCreate && assignUsers.isPending}
              isSearch
            />
            {delegateOnCreate && assignUsers.isError && (
              <Pressable
                accessibilityRole="button"
                onPress={() => void assignUsers.refetch()}
              >
                <CustomText color="#B91C1C">
                  Could not load assignees. Tap to retry.
                </CustomText>
              </Pressable>
            )}
            {errors.srManager && touched.srManager && (
              <CustomText style={styles.errorText}>
                {errors.srManager}
              </CustomText>
            )}
          </View>
        )}
        {canChooseOwnership && (
          <LeadOwnershipSelect
            value={assigningToOther ? "marketing" : values.ownership}
            disabled={assigningToOther}
            onChange={(ownership: string) =>
              setFieldValue("ownership", ownership)
            }
          />
        )}
      </View>

      {!data?._id && (
        <View style={styles.questions}>
          <CustomText style={styles.questionsTitle}>
            Questions &amp; answers (optional)
          </CustomText>
          {manualQuestions.map((row, index) => (
            <View key={row.id} style={styles.questionRow}>
              <View style={styles.questionHeader}>
                <CustomText style={styles.questionLabel}>
                  Question {index + 1}
                </CustomText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove question ${index + 1}`}
                  hitSlop={8}
                  disabled={isLoading}
                  onPress={() =>
                    setManualQuestions((rows) =>
                      rows.filter(({ id }) => id !== row.id),
                    )
                  }
                >
                  <CustomText style={styles.removeQuestion}>Remove</CustomText>
                </Pressable>
              </View>
              <TextInput
                accessibilityLabel={`Question ${index + 1}`}
                onFocus={onFormInputFocus}
                onBlur={onFormInputBlur}
                placeholder="Enter question"
                style={styles.questionInput}
                editable={!isLoading}
                maxLength={MAX_QUESTION_LENGTH}
                value={row.question}
                onChangeText={(text) =>
                  updateQuestion(row.id, "question", text)
                }
              />
              <CustomText style={styles.questionLabel}>
                Answer {index + 1}
              </CustomText>
              <TextInput
                accessibilityLabel={`Answer ${index + 1}`}
                onFocus={onFormInputFocus}
                onBlur={onFormInputBlur}
                placeholder="Enter answer"
                style={[styles.questionInput, styles.answerInput]}
                editable={!isLoading}
                maxLength={MAX_ANSWER_LENGTH}
                multiline
                value={row.answer}
                onChangeText={(text) => updateQuestion(row.id, "answer", text)}
              />
              {submitCount > 0 && isIncompleteQuestion(row) && (
                <CustomText color="#B91C1C">
                  Enter both a question and an answer.
                </CustomText>
              )}
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: addQuestionDisabled }}
            disabled={addQuestionDisabled}
            style={styles.addQuestion}
            onPress={() => {
              const id = nextQuestionId.current++;
              setManualQuestions((rows) =>
                rows.length < MAX_QUESTIONS
                  ? [...rows, { id, question: "", answer: "" }]
                  : rows,
              );
            }}
          >
            <CustomText
              style={[
                styles.addQuestionText,
                addQuestionDisabled && styles.addQuestionDisabled,
              ]}
            >
              Add question
            </CustomText>
            <Feather
              name="plus"
              size={18}
              color={addQuestionDisabled ? "#64748B" : "#1D4ED8"}
            />
          </Pressable>
        </View>
      )}

      <CustomBtn
        title="Submit"
        onPress={handleSubmit}
        containerStyle={{ margin: 20 }}
        isLoading={isLoading}
      />
    </View>
  );
};

export default AddSingleLead;

const styles = StyleSheet.create({
  questions: { gap: 10, marginTop: 16 },
  questionsTitle: { color: "#0F172A", fontSize: 15, fontWeight: "600" },
  questionRow: {
    gap: 8,
    padding: 12,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 10,
  },
  questionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  questionLabel: { color: "#334155", fontWeight: "500" },
  removeQuestion: { color: "#B91C1C", fontSize: 13 },
  questionInput: {
    color: "#0F172A",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  answerInput: { minHeight: 64, textAlignVertical: "top" },
  addQuestion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    marginBottom: 12,
    paddingHorizontal: 12,
    borderColor: "#BFDBFE",
    borderWidth: 1,
    borderRadius: 8,
  },
  addQuestionText: { color: "#1D4ED8", fontSize: 14, fontWeight: "500" },
  addQuestionDisabled: { color: "#64748B" },
  errorText: {
    color: "red",
    marginTop: -14,
    marginBottom: 15,
  },
  contactErrorText: {
    color: "red",
    marginBottom: 15,
  },
});
