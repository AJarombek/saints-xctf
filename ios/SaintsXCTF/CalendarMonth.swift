//
//  CalendarMonth.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import Foundation

/**
 A month in the calendar.  It's shown as six weeks, so it can start and end with days of other months.
 */
struct CalendarMonth: Equatable {
    static let weeks = 6
    private static let titleFormatter = Dates.formatter("MMMM yyyy")

    let firstOfMonth: Date
    let startsOnSunday: Bool

    init(containing day: Date, startsOnSunday: Bool) {
        let components = Dates.utcCalendar.dateComponents([.year, .month], from: day)
        self.firstOfMonth = Dates.utcCalendar.date(from: components) ?? day
        self.startsOnSunday = startsOnSunday
    }

    var title: String {
        return CalendarMonth.titleFormatter.string(from: firstOfMonth)
    }

    var weekdays: [String] {
        let weekdays = ["MON", "TUE", "WED", "THU", "FRI", "SAT"]
        return startsOnSunday ? ["SUN"] + weekdays : weekdays + ["SUN"]
    }

    var days: [Date] {
        let start = Dates.startOfWeek(firstOfMonth, startsOnSunday: startsOnSunday)
        return (0..<CalendarMonth.weeks * 7).map { Dates.add(days: $0, to: start) }
    }

    func contains(_ day: Date) -> Bool {
        return Dates.utcCalendar.isDate(day, equalTo: firstOfMonth, toGranularity: .month)
    }

    func moved(months: Int) -> CalendarMonth {
        let month = Dates.utcCalendar.date(byAdding: .month, value: months, to: firstOfMonth) ?? firstOfMonth
        return CalendarMonth(containing: month, startsOnSunday: startsOnSunday)
    }
}
