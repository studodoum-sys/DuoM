import { dayId } from "./client-ip.ts";
import { hit } from "./limit.ts";

// The sign-in library lets one caller send three code mails a minute, on each of these three paths. That is enough to fill
// a stranger's inbox, or to use up the day's mails in minutes so that nobody gets a code.
const SENDS = new Set(["/email-otp/send-verification-otp", "/email-otp/request-password-reset", "/forget-password/email-otp"]);
const HOUR = 3_600_000;
const TO_ONE = 5; // an hour, to one address
const FROM_ONE = 20; // a day, from one caller: a class or an office signs up from one

export function tooManyCodes(path: string | undefined, email: unknown, ip: string) {
  if (!path || !SENDS.has(path)) return false;
  return !hit(`code-day:${dayId(ip)}`, FROM_ONE, 24 * HOUR) || !hit(`code:${String(email).trim().toLowerCase()}`, TO_ONE, HOUR);
}
