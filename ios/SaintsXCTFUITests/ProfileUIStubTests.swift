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
        apiStubs.stubRequest(path: "/v2/users/andy", jsonData: UserStubs().andyData)
        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        apiStubs.stubRangeView(username: "andy", miles: 7.28)
        app.launch()
        signIn(app: app, username: "andy", password: "password")

        let tabBar = app.tabBars["Tab Bar"]
        tabBar.buttons["Profile"].tap()

        app.otherElements["monthlyCalendar"].tap()

        let day1 = app.staticTexts["miles1"]
        let loaded = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "value == %@", "7.28\n Miles"), object: day1)
        wait(for: [loaded], timeout: slowTimeout)

        app.buttons["prev"].tap()

        // XCTAssertEqual(day1, "2.87\n Miles")
        app.otherElements["totalWeek1"].tap()
    }

    func testShowsCalendarDataSundayWeekstart() throws {
        apiStubs.stubRequest(path: "/v2/users/andy", jsonData: UserStubs().andySundayWeekStartData)
        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        apiStubs.stubRangeView(username: "andy", miles: 7.28)
        app.launch()
        signIn(app: app, username: "andy", password: "password")
    }
}
