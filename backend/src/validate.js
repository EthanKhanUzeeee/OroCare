// Checks everything the website sends. Each check returns the clean value or refuses with a 400.
import { HttpError } from "./http-error.js";
import { CROWD_LEVELS, DOCTOR_STATES, FACILITIES, formatTime, parseTime, SERVICES, TODAY_STATES } from "./rules.js";

const refuse = (message) => {
    throw new HttpError(400, message);
};

const oneOf = (list, message) => (value) => (list.includes(value) ? value : refuse(message));
const wholeNumber = (value, min, max, message) =>
    Number.isInteger(value) && value >= min && value <= max ? value : refuse(message);

export const facility = oneOf(FACILITIES, "That facility is not in OroCare.");
export const service = oneOf(SERVICES, "That service is not in OroCare.");
export const today = oneOf(TODAY_STATES, "Choose confirmed, scheduled or unavailable for today.");
export const crowd = oneOf(CROWD_LEVELS, "Choose Not Busy, Busy, Very Busy or Unknown.");
export const active = oneOf([true, false], "Active must be true or false.");
export const doctorIn = oneOf([true, false, null], "Doctor in must be true, false or empty.");
export const version = (value) => wholeNumber(value, 1, 2147483647, "The version number is not right.");
export const waiting = (value) =>
    value === null ? null : wholeNumber(value, 0, 999, "People waiting must be a whole number from 0 to 999.");

export function cutoff(value) {
    if (value === null) return null;
    const minutes = typeof value === "string" ? parseTime(value) : null;
    return minutes === null ? refuse("Write the cutoff like 4:00 PM.") : formatTime(minutes);
}

// One line of plain text. Line breaks become spaces and hidden control characters are refused.
function plainText(value, min, max, message) {
    if (typeof value !== "string") return refuse(message);
    const text = value.replace(/\s+/g, " ").trim();
    const length = [...text].length;
    return length < min || length > max || /\p{Cc}/u.test(text) ? refuse(message) : text;
}

export const note = (value) => plainText(value, 0, 200, "The note must be plain text of 200 characters or fewer.");
export const reason = (value) => plainText(value, 0, 120, "The reason must be plain text of 120 characters or fewer.");
export const name = (value) => plainText(value, 1, 80, "Write a name of 80 characters or fewer.");

export function email(value) {
    const text = typeof value === "string" ? value.trim().toLowerCase() : "";
    const ok = text.length <= 254 && /^[!-~]+$/.test(text) && /^[^@<>]+@[^@<>.]+(\.[^@<>.]+)+$/.test(text);
    return ok ? text : refuse("Write a full email address.");
}

export const newPassword = (value) =>
    typeof value === "string" && [...value].length >= 12 && [...value].length <= 128
        ? value : refuse("The password must have 12 to 128 characters.");

// For signing in: any text is allowed, because a wrong one is simply a wrong password
export const anyText = (value) => (typeof value === "string" ? value : refuse("Email and password are needed."));

export const userId = (value) =>
    typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
        ? value.toLowerCase() : refuse("That staff member is not right.");

// Every doctor of the facility, each marked in, on a break, out or not set (null), with an optional note. null keeps them as they are.
export function doctors(value) {
    if (value === null) return null;
    if (!Array.isArray(value) || value.length > 80) return refuse("The list of doctors is not right.");
    const checks = {
        id: userId,
        state: oneOf([...DOCTOR_STATES, null], "A doctor must be in, on a break, out or not set."),
        note: (text) => plainText(text, 0, 60, "A doctor's note must be plain text of 60 characters or fewer."),
    };
    return value.map((mark) => readFields(mark, checks));
}

// Refuses missing and extra fields, then runs each field's own check
export function readFields(input, checks) {
    if (input === null || typeof input !== "object" || Array.isArray(input)) refuse("Request not understood.");
    if (Object.keys(input).some((key) => !Object.hasOwn(checks, key))) refuse("The request has a field that is not allowed.");
    return Object.fromEntries(
        Object.entries(checks).map(([key, check]) => {
            if (!Object.hasOwn(input, key)) refuse(`The request is missing: ${key}.`);
            return [key, check(input[key])];
        })
    );
}
