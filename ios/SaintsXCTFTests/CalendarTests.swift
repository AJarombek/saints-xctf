//
//  CalendarTests.swift
//  SaintsXCTFTests
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import XCTest

@testable import SaintsXCTF

/**
 Tests for the days in the monthly calendar and the weekly graph.
 */
class CalendarTests: XCTestCase {

    func testMonthThatStartsWithDaysOfAnotherMonth() {
        // December 1st, 2026 is a Tuesday
        let month = CalendarMonth(containing: day("2026-12-23"), startsOnSunday: false)
        XCTAssertEqual(month.title, "December 2026")
        XCTAssertEqual(month.weekdays.first, "MON")
        XCTAssertEqual(month.days.count, 42)
        XCTAssertEqual(month.days.first, day("2026-11-30"))
        XCTAssertEqual(month.days.last, day("2027-01-10"))
        XCTAssertFalse(month.contains(day("2026-11-30")))
        XCTAssert(month.contains(day("2026-12-01")))

        let fromSunday = CalendarMonth(containing: day("2026-12-23"), startsOnSunday: true)
        XCTAssertEqual(fromSunday.weekdays.first, "SUN")
        XCTAssertEqual(fromSunday.days.first, day("2026-11-29"))
    }

    func testMonthThatStartsOnASunday() {
        // November 1st, 2026 is a Sunday
        let month = CalendarMonth(containing: day("2026-11-01"), startsOnSunday: false)
        XCTAssertEqual(month.days.first, day("2026-10-26"))
        XCTAssertEqual(CalendarMonth(containing: day("2026-11-01"), startsOnSunday: true).days.first, day("2026-11-01"))
    }

    func testMovesToOtherMonths() {
        let month = CalendarMonth(containing: day("2026-12-31"), startsOnSunday: false)
        XCTAssertEqual(month.moved(months: 1).title, "January 2027")
        XCTAssertEqual(month.moved(months: -1).title, "November 2026")
        XCTAssertEqual(month.moved(months: 1).moved(months: -1), month)
    }

    func testTodayIsTheDayOfTheUser() {
        // Late in the evening in New York, it's already the next day in UTC
        let now = Dates.timestamp("Fri, 01 Jan 2027 03:00:00 GMT")!
        var newYork = Calendar(identifier: .gregorian)
        newYork.timeZone = TimeZone(identifier: "America/New_York")!
        XCTAssertEqual(Dates.today(now: now, calendar: newYork), day("2026-12-31"))
    }

    func testGraphEndsWithTheCurrentWeek() {
        // December 20th, 2026 is a Sunday, the last day of a week that starts on Monday
        XCTAssertEqual(WeeklyMileage.firstDay(today: day("2026-12-20"), startsOnSunday: false), day("2026-10-12"))
        XCTAssertEqual(WeeklyMileage.firstDay(today: day("2026-12-20"), startsOnSunday: true), day("2026-10-18"))
        XCTAssertEqual(WeeklyMileage.firstDay(today: day("2026-12-21"), startsOnSunday: false), day("2026-10-19"))
    }

    func testAddsUpWeeks() {
        let activities = [
            activity("Mon, 12 Oct 2026 00:00:00 GMT", miles: 3, feel: 4),
            activity("Sun, 18 Oct 2026 00:00:00 GMT", miles: 4.5, feel: 9),
            activity("Mon, 19 Oct 2026 00:00:00 GMT", miles: 1, feel: 7),
        ]
        let weeks = WeeklyMileage.weeks(of: activities, from: day("2026-10-12"))
        XCTAssertEqual(weeks.count, 10)
        XCTAssertEqual(weeks[0], WeeklyMileage(start: day("2026-10-12"), miles: 7.5, feel: 6))
        XCTAssertEqual(weeks[1], WeeklyMileage(start: day("2026-10-19"), miles: 1, feel: 7))
        XCTAssertEqual(weeks[2], WeeklyMileage(start: day("2026-10-26"), miles: 0, feel: nil))
    }

    func testFilterCode() {
        XCTAssertEqual(ExerciseFilter().code, "r")
        XCTAssertEqual(ExerciseFilter(run: false, bike: true, swim: false, other: true).code, "bo")
        XCTAssertEqual(ExerciseFilter(run: false).code, "")
    }

    private func day(_ text: String) -> Date {
        return Dates.day(text)!
    }

    private func activity(_ date: String, miles: Double, feel: Int) -> RangeView {
        return RangeView(JSON: ["date": date, "miles": miles, "feel": feel])!
    }
}
