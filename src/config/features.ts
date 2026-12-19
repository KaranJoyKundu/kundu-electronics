/**
 * Storefront feature switches and owner-editable content.
 * Nothing here is a business claim: policy, warranty, delivery and payment facts
 * stay in business.ts or the database. Add real values there, then switch on.
 */
export const features = {
  /** Phone bottom navigation. Off by default so the approved phone layout is untouched. */
  mobileBottomNav: false,
  /** Floating WhatsApp/call dock (desktop only). */
  contactDock: true,
  /** Sticky header on desktop and tablet. */
  stickyHeader: true,
  /** Deal countdown: set an ISO date (for example "2027-01-15T23:59:00+06:00") to show a timer. */
  dealEndsAt: null as string | null,
} as const;

/** Popular searches shown in the empty search panel. Generic component names only. */
export const popularSearches = ["Arduino", "ESP32", "Servo motor", "Resistor", "Sensor", "Battery"] as const;

/** Weekly schedule for the live open/closed badge. 24/7 until the owner sets real hours. */
export const openingSchedule = {
  timeZone: "Asia/Dhaka",
  alwaysOpen: true,
  /** Used only when alwaysOpen is false. Day 0 is Sunday. Times are 24-hour "HH:MM". */
  days: {} as Record<number, { open: string; close: string } | null>,
} as const;
