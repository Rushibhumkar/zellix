import React from "react";
import DropdownRNE from "../../../myComponents/DropdownRNE/DropdownRNE";

const options = [
  { _id: "personal", name: "Personal Lead" },
  { _id: "marketing", name: "Marketing Lead" },
];

export default function LeadOwnershipSelect({ value, onChange }) {
  return (
    <DropdownRNE
      arrOfObj={options}
      label="Lead Type"
      containerStyle={{ flexGrow: 1, flexBasis: 150, marginBottom: 15 }}
      initialValue={value}
      onChange={onChange}
    />
  );
}
