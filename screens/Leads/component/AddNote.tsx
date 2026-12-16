import { Keyboard, View } from "react-native";
import React, { useEffect, useRef } from "react";
import ModalWithBlur from "../../../myComponentsHRM/ModalWithBlur/ModalWithBlur";
import CustomBtn from "../../../myComponents/CustomBtn/CustomBtn";
import CustomInput from "../../../myComponents/CustomInput/CustomInput";
import { useFormik } from "formik";
import MainTitle from "../../../myComponents/MainTitle/MainTitle";
import { addLeadNote, leadWriteErrorMessage, updateLeadNote } from "../../../services/rootApi/leadApi";
import { AppToastHost, useAppToast } from "../../../components/AppToast";


import type { AppToastHostHandle } from "../../../components/AppToast";

interface TAddNote {
  modal: { visible: boolean; openModal: any; closeModal: any };
  refetch: () => void;
  leadID: string;
  notesId?: string;
  type?: string;
  remark?: string;
}

const AddNote = ({ modal, refetch, leadID, notesId, type, remark }: TAddNote) => {
  const toast = useAppToast();
  const toastHost = useRef<AppToastHostHandle>(null);
  const inputRef = useRef<any>(null);
  const formik = useFormik({
    initialValues: { note: "" },
    onSubmit: async ({ note }, { resetForm }) => {
      if (!leadID || !note.trim()) return;
      const payload = { id: leadID, note: note.trim(), type };

      try {
        if (notesId) await updateLeadNote({ ...payload, noteId: notesId });
        else await addLeadNote(payload);
      } catch (error) {
        toast.error(leadWriteErrorMessage(error, "Failed to save note."), {}, toastHost.current);
        return;
      }

      resetForm();
      Keyboard.dismiss();
      modal.closeModal();
      toast.success(notesId ? "Note updated successfully" : "Note added successfully");
      refetch();
    },
  });
  const { resetForm, isSubmitting } = formik;

  useEffect(() => {
    if (!modal.visible) return;
    resetForm({ values: { note: remark ?? "" } });
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(focusTimer);
  }, [modal.visible, remark, resetForm]);

  const close = () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    modal.closeModal();
  };

  return (
    <ModalWithBlur
      visible={modal.visible}
      onClose={close}
      overlay={<AppToastHost ref={toastHost} />}
    >
      <MainTitle
        title={notesId ? "Update Note" : "Add Note"}
        containerStyle={{ marginBottom: 20 }}
      />

      <CustomInput
        ref={inputRef}
        multiline
        placeholder=" "
        value={formik.values.note}
        onChangeText={(v) => formik.setFieldValue("note", v)}
        containerStyle={{ marginBottom: 20 }}
        inputStyle={{ height: 100, textAlignVertical: "top" }}
      />
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <CustomBtn
          title="Close"
          onPress={close}
          disabled={isSubmitting}
          containerStyle={{
            width: 100,
            padding: 0,
          }}
          textStyle={{ fontSize: 15, padding: 5 }}
          gradientContStyle={{ paddingVertical: 8 }}
        />
        <CustomBtn
          title={notesId ? "Update Note" : "Add Note"}
          onPress={formik.handleSubmit}
          isLoading={formik.isSubmitting}
          containerStyle={{ width: 150, padding: 0 }}
          textStyle={{ fontSize: 15, padding: 5 }}
          disabled={!leadID || !formik.values.note.trim() || isSubmitting}
          gradientContStyle={{ paddingVertical: 8 }}
        />
      </View>
    </ModalWithBlur>
  );
};

export default AddNote;
