//
//  ProfileUIStubTests.swift
//  SaintsXCTFUITests
//
//  Created by Andrew Jarombek on 6/4/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import XCTest

class ProfileUIStubTests: XCTestCase {

    let apiStubs = Stubs()

    lazy var app = XCUIApplication()

    override func setUpWithError() throws {
        try apiStubs.start()
        app.launchArguments += ["UI_STUB_TESTING"]
        continueAfterFailure = false
    }

    override func tearDownWithError() throws {
        apiStubs.stop()
    }

    func testShowsCalendarDataMondayWeekstart() throws {
        openProfile(userData: UserStubs().andyData)
        app.otherElements["monthlyCalendar"].tap()

        XCTAssert(element(label: "Total of week 1", value: "7.28 miles").waitForExistence(timeout: slowTimeout))
        XCTAssert(app.staticTexts["MON"].frame.minX < app.staticTexts["SUN"].frame.minX)

        let month = formatter.string(from: Date())
        XCTAssert(app.staticTexts[month].exists)
        app.buttons["Previous Month"].tap()
        XCTAssertFalse(app.staticTexts[month].exists)
        XCTAssert(element(label: "Total of week 1", value: "7.28 miles").waitForExistence(timeout: slowTimeout))
        app.buttons["Next Month"].tap()
        XCTAssert(app.staticTexts[month].exists)

        // Without a type of exercise there are no miles
        XCTAssert(app.buttons["Run"].isSelected)
        app.buttons["Run"].tap()
        XCTAssert(element(label: "Total of week 1", value: "0.00 miles").waitForExistence(timeout: slowTimeout))
    }

    func testShowsCalendarDataSundayWeekstart() throws {
        openProfile(userData: UserStubs().andySundayWeekStartData)
        app.otherElements["monthlyCalendar"].tap()

        XCTAssert(element(label: "Total of week 1", value: "7.28 miles").waitForExistence(timeout: slowTimeout))
        XCTAssert(app.staticTexts["SUN"].frame.minX < app.staticTexts["MON"].frame.minX)
    }

    func testShowsWeeklyGraph() throws {
        openProfile(userData: UserStubs().andyData)
        app.otherElements["weeklyGraph"].tap()

        let weeks = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Week of '"))
        let firstWeek = weeks.matching(NSPredicate(format: "value == '7.3 miles'")).firstMatch
        XCTAssert(firstWeek.waitForExistence(timeout: slowTimeout))
        XCTAssertEqual(weeks.count, 10)

        app.buttons["Run"].tap()
        XCTAssert(firstWeek.waitForNonExistence(timeout: slowTimeout))
    }

    private let formatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = "MMMM yyyy"
        return formatter
    }()

    private func element(label: String, value: String) -> XCUIElement {
        let predicate = NSPredicate(format: "label == %@ AND value == %@", label, value)
        return app.descendants(matching: .any).matching(predicate).firstMatch
    }

    /**
     Sign in, and open the profile of a user who ran 7.28 miles on the first day of every period
     */
    private func openProfile(userData: Data) {
        apiStubs.stubRequest(path: "/v2/users/andy", jsonData: userData)
        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        apiStubs.stubRangeView(username: "andy", miles: 7.28)
        app.launch()
        signOut(app: app)
        signIn(app: app, username: "andy", password: "password")

        // The pages from before signing out stay open below the new ones until the app restarts
        app.launch()
        waitForFirstPage(app: app)
        app.tabBars["Tab Bar"].buttons["Profile"].tap()
    }
}
