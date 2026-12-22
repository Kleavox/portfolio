import type { BoardModelId } from "./models.generated";

export type PartGroup =
  | "power"
  | "data"
  | "sensing"
  | "protection"
  | "interface"
  | "passive";

export type PartNote = {
  ref: string;
  part: string;
  role: string;
  group: PartGroup;
};

export const GROUP_STYLE: Record<
  PartGroup,
  { pad: string; text: string; wash: string }
> = {
  power: { pad: "bg-warn", text: "text-warn", wash: "kvx-wash-power" },
  data: { pad: "bg-info", text: "text-info", wash: "kvx-wash-data" },
  sensing: { pad: "bg-ok", text: "text-ok", wash: "kvx-wash-sensing" },
  protection: { pad: "bg-danger", text: "text-danger", wash: "kvx-wash-protection" },
  interface: { pad: "bg-quiet", text: "text-quiet", wash: "kvx-wash-interface" },
  passive: { pad: "bg-quiet", text: "text-quiet", wash: "kvx-wash-passive" },
};

export const BOARD_PARTS: Record<BoardModelId, readonly PartNote[]> = {
  deltat32: [
    { ref: "J3", part: "USB-C", role: "Power and Programming", group: "power" },
    { ref: "U3", part: "MCP73831", role: "LiPo Charger", group: "power" },
    { ref: "U4", part: "SY8088", role: "Buck Regulator", group: "power" },
    { ref: "L1", part: "2.2 uH Inductor", role: "Buck Output", group: "power" },
    { ref: "Q1", part: "DMG3415U", role: "P-FET Load Switch", group: "power" },
    { ref: "J2", part: "JST PH2.0", role: "Battery", group: "power" },
    { ref: "U41", part: "LN1134A", role: "Sensor LDO", group: "power" },
    { ref: "U1", part: "ESP32-C3-MINI-1", role: "MCU Module", group: "data" },
    { ref: "Y1", part: "32.768 kHz Crystal", role: "RTC Timebase", group: "data" },
    { ref: "J1", part: "4-Pin Header", role: "Sensor Link", group: "data" },
    { ref: "J41", part: "JST SH1.0", role: "Link to Main Board", group: "data" },
    { ref: "Q41", part: "BSS138", role: "Level Shift", group: "data" },
    { ref: "Q42", part: "BSS138", role: "Level Shift", group: "data" },
    { ref: "U44", part: "BMI270", role: "6-Axis IMU", group: "sensing" },
    { ref: "U45", part: "LIS3MDL", role: "Magnetometer", group: "sensing" },
    { ref: "U42", part: "MAX30102", role: "Optical Heart Rate", group: "sensing" },
    { ref: "D2", part: "LESD8D3.3", role: "ESD Clamp", group: "protection" },
    { ref: "D6", part: "LESD5D5.0", role: "ESD Clamp", group: "protection" },
    { ref: "D8", part: "LESD5D5.0", role: "ESD Clamp", group: "protection" },
    { ref: "D9", part: "LESD5D5.0", role: "ESD Clamp", group: "protection" },
    { ref: "D5", part: "B5819W", role: "Schottky", group: "protection" },
    { ref: "D7", part: "B5819W", role: "Schottky", group: "protection" },
    { ref: "SW1", part: "Button", role: "Boot", group: "interface" },
    { ref: "SW2", part: "Button", role: "Reset", group: "interface" },
    { ref: "D1", part: "WS2812B", role: "Addressable LED", group: "interface" },
    { ref: "D3", part: "White LED", role: "Indicator", group: "interface" },
    { ref: "D4", part: "Red LED", role: "Charge Status", group: "interface" },
  ],
};
