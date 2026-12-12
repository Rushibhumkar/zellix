import React from "react";
import DropdownRNE from "../../../myComponents/DropdownRNE/DropdownRNE";

const options = [
  { _id: "personal", name: "Personal Lead" },
  { _id: "marketing", name: "Marketing Lead" },
];

export default function LeadOwnershipSelect({
  value,
  onChange,
  disabled = false,
}) {
  return (
    <DropdownRNE
      arrOfObj={options}
      label="Lead Type"
      containerStyle={{ marginBottom: 15 }}
      initialValue={value}
      disabled={disabled}
      onChange={onChange}
    />
  );
}
