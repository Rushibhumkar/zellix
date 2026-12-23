export const color = {
  primaryColor: "#2D67C6",
  secondaryColor: "#411970",
  primary200: "#73A3E6",
  secondary200: "#7D5DA3",
  primary50: "#b0c8e9ff",
  secondary50: "#a08fb5ff",
  primary800: "#1E4583",
  secondary800: "#2B114A",
  primaryFade: "#ecf2f9ff",
  secondaryFade: "#f3ecf9ff",

  saffronMango: "#2D67C6",
  darkBlack: "#010006",
  white: "#FFFFFF",
  gray: "#E3DFE3",
  textGray: "#979598",
  paleGrey: "#FCFAFA",
  grayBtn: "#BFBFBF",
  placeholderGrey: "#d3d3d3",
  green: "rgba(3, 161, 0, 1)",
  selectedBg: "rgba(227, 237, 252, 1)",
  listCardBg: "#FCFAFA",
  hrmHeaderText: "#463812",
  hrmYellowText: "#2D67C6",
  red: "#FF0000",
  approve: "#4ABC04",
  reject: "#FF0000",
  pending: "#411970",
  new: "#0095FF",
  forwarded: "#000080",
  prussianBlue: "#002E6B",
  dullRed: "#C10404",
  goldenYellow: "#2D67C6",
  titleColor: "#3c59a9ff",
  mainTxtColor: "#2E67BE",
  mainTxtColorFade: "#2e68be4a",
  color1: "#4985F2",
  strokeColor: "#739FE1",
  darkBluTxtColor: "#07091bff",

  borderColor: "#739FE133",
};

const headerGradientDirection = {
  start: { x: 0, y: 0.5 },
  end: { x: 1, y: 0.5 },
};

export const crmHeaderGradient = {
  ...headerGradientDirection,
  colors: ["#2452FA", "#6CA8FF"] as const,
};

export const hrmsHeaderGradient = {
  ...headerGradientDirection,
  colors: [color.mainTxtColor, color.color1] as const,
};
