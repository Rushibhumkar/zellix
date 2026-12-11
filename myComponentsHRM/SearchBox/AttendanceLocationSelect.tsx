import React from "react";
import FuzzySearchDropdown from "../../components/common/FuzzySearchDropdown";
import type { SiteVisitLocation } from "../../services/hrmApi/siteVisitLocationsApi";

type Props = {
  data: SiteVisitLocation[];
  value?: string;
  open: boolean;
  disabled?: boolean;
  reservedHeight?: number;
  onOpenChange: (open: boolean) => void;
  onChange: (location: SiteVisitLocation) => void;
};
const locationLabel = (location: SiteVisitLocation) => location.displayName || location.name;
const locationValue = (location: SiteVisitLocation) => location._id;
const locationSearchTerms = (location: SiteVisitLocation) => [location.name, location.developerName];

export default function AttendanceLocationSelect(props: Props) {
  return <FuzzySearchDropdown {...props} getLabel={locationLabel} getValue={locationValue}
    getSearchTerms={locationSearchTerms} placeholder="Select attendance location"
    searchPlaceholder="Search sales centers or office" clearSearchLabel="Clear location search" emptyMessage="No matching locations." />;
}
