import moment from "moment";

const dubaiCalendarDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dubai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dubaiCalendarDay() {
  const parts = dubaiCalendarDate.formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value;
  return moment.utc(`${value("year")}-${value("month")}-${value("day")}`, "YYYY-MM-DD", true);
}

export const dubaiMeetingDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dubai",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
