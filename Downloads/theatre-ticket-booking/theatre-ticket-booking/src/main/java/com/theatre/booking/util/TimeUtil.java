package com.theatre.booking.util;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Show times are stored in one canonical format: "07:30 PM".
 * Accepts 24-hour ("19:30") and 12-hour ("7:30 pm") input.
 */
public final class TimeUtil {

    private static final Pattern PATTERN =
            Pattern.compile("^(\\d{1,2}):(\\d{2})\\s?(AM|PM)?$", Pattern.CASE_INSENSITIVE);

    private TimeUtil() {
    }

    /** Returns the canonical "hh:mm AM/PM" text, or null when the input is not a valid time. */
    public static String normalize(String raw) {
        if (raw == null) {
            return null;
        }
        Matcher m = PATTERN.matcher(raw.trim());
        if (!m.matches()) {
            return null;
        }
        int hour = Integer.parseInt(m.group(1));
        int minute = Integer.parseInt(m.group(2));
        String suffix = m.group(3);
        if (suffix != null) {
            if (hour < 1 || hour > 12) {
                return null;
            }
            hour = hour % 12;
            if (suffix.equalsIgnoreCase("PM")) {
                hour += 12;
            }
        }
        if (hour > 23 || minute > 59) {
            return null;
        }
        return format(hour, minute);
    }

    /** Minutes since midnight of a canonical time (used for sorting). */
    public static int minutesOfDay(String canonical) {
        Matcher m = PATTERN.matcher(canonical.trim());
        if (!m.matches()) {
            return 0;
        }
        int hour = Integer.parseInt(m.group(1)) % 12;
        if ("PM".equalsIgnoreCase(m.group(3))) {
            hour += 12;
        }
        return hour * 60 + Integer.parseInt(m.group(2));
    }

    private static String format(int hour24, int minute) {
        String suffix = hour24 >= 12 ? "PM" : "AM";
        int hour12 = hour24 % 12 == 0 ? 12 : hour24 % 12;
        return String.format("%02d:%02d %s", hour12, minute, suffix);
    }
}
