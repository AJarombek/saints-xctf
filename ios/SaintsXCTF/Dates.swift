//
//  Dates.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import Foundation

/**
 Dates in the formats of the API.  The API has dates without a time zone, so they're all handled as UTC.
 */
enum Dates {

    static let utcCalendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        return calendar
    }()

    private static let dayFormatter = formatter("yyyy-MM-dd")
    private static let timestampFormatter = formatter("E, dd MMM yyyy HH:mm:ss zzz")

    /**
     Read a day, for example "2026-12-23"
     */
    static func day(_ text: String) -> Date? {
        return dayFormatter.date(from: text)
    }

    /**
     Write a day, for example "2026-12-23"
     */
    static func string(day: Date) -> String {
        return dayFormatter.string(from: day)
    }

    /**
     Read a timestamp, for example "Wed, 23 Dec 2026 15:00:00 GMT"
     */
    static func timestamp(_ text: String) -> Date? {
        return timestampFormatter.date(from: text)
    }

    /**
     Get the day that it is for the user.
     */
    static func today(now: Date = Date(), calendar: Calendar = .current) -> Date {
        return utcCalendar.date(from: calendar.dateComponents([.year, .month, .day], from: now)) ?? now
    }

    /**
     Get the first day of the week that a day is in.
     */
    static func startOfWeek(_ day: Date, startsOnSunday: Bool) -> Date {
        let weekday = utcCalendar.component(.weekday, from: day)
        let daysIntoWeek = (weekday - (startsOnSunday ? 1 : 2) + 7) % 7
        return add(days: -daysIntoWeek, to: day)
    }

    static func add(days: Int, to day: Date) -> Date {
        return utcCalendar.date(byAdding: .day, value: days, to: day) ?? day
    }

    static func days(from start: Date, to end: Date) -> Int {
        return utcCalendar.dateComponents([.day], from: start, to: end).day ?? 0
    }

    /**
     Create a formatter for texts in the app.
     - parameters:
     - format: Format of the text, for example "MMM dd, yyyy"
     - timeZone: The time zone to show, which is UTC for days
     */
    static func formatter(_ format: String, timeZone: TimeZone? = TimeZone(secondsFromGMT: 0)) -> DateFormatter {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = timeZone
        formatter.dateFormat = format
        return formatter
    }
}
