import { openingSchedule } from "@/config/features";

export interface OpenStatus { open: boolean; always: boolean }

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}

/** Live open or closed status in the shop's time zone. */
export function getOpenStatus(now: Date = new Date()): OpenStatus {
  if (openingSchedule.alwaysOpen) return { open: true, always: true };
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: openingSchedule.timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const weekday = parts.find((part) => part.type === "weekday")?.value ?? "Sun";
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  const dayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
  const hours = openingSchedule.days[dayIndex];
  if (!hours) return { open: false, always: false };
  const current = hour * 60 + minute;
  return { open: current >= toMinutes(hours.open) && current < toMinutes(hours.close), always: false };
}
