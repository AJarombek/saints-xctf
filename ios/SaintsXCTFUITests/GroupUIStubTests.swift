//
//  GroupUIStubTests.swift
//  SaintsXCTFUITests
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import XCTest

/**
 Tests for the pages of a group with a stubbed API.
 */
class GroupUIStubTests: XCTestCase {
    lazy var app = XCUIApplication()
    let apiStubs = Stubs()

    override func setUpWithError() throws {
        continueAfterFailure = false
        app.launchArguments += Stubs.launchArguments
        try apiStubs.start()

        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        apiStubs.stubRequest(path: "/v2/log_feed/group/5/25/0", jsonData: LogFeedStubs().pageOneData)
        stub("/v2/groups/saintsxctf/alumni", ["group": group])
        stub("/v2/groups/members/saintsxctf/alumni", ["group_members": members])
        stub("/v2/groups/leaderboard/5", ["leaderboard": []])
        stub(
            "/v2/groups/leaderboard/5/month",
            ["leaderboard": [miles("andy", "Andy", run: 9.5), miles("sam", "Sam", run: 80)]])
        stub("/v2/groups/leaderboard/5/week", ["leaderboard": [miles("andy", "Andy", run: 3, bike: 20.25)]])
    }

    override func tearDownWithError() throws {
        apiStubs.stop()
    }

    func testShowsGroupAndMembers() throws {
        openGroup()
        XCTAssert(app.staticTexts["Members: 2"].exists)
        XCTAssert(app.staticTexts["Everybody who graduated."].exists)

        app.buttons["Members"].tap()
        XCTAssert(app.staticTexts["Member since Dec 23, 2016"].firstMatch.waitForExistence(timeout: slowTimeout))
        XCTAssertFalse(app.staticTexts["Nina Parks"].exists)

        apiStubs.stubRequest(path: "/v2/users/sam", jsonData: UserStubs().samData)
        app.staticTexts["Sam Parks"].tap()
        XCTAssert(app.staticTexts["@sam"].waitForExistence(timeout: slowTimeout))
    }

    func testShowsLeaderboard() throws {
        openGroup()
        app.buttons["Leaderboard"].tap()
        XCTAssert(app.staticTexts["1, Sam Parks, 80.00 miles"].waitForExistence(timeout: slowTimeout))
        XCTAssert(app.staticTexts["2, Andy Parks, 9.50 miles"].exists)
        XCTAssert(app.buttons["Past Month"].isSelected)

        app.buttons["All Time"].tap()
        XCTAssert(app.staticTexts["No exercises in this time"].waitForExistence(timeout: slowTimeout))

        app.buttons["Past Week"].tap()
        XCTAssert(app.staticTexts["1, Andy Parks, 3.00 miles"].waitForExistence(timeout: slowTimeout))
        app.buttons["Bike"].tap()
        XCTAssert(app.staticTexts["1, Andy Parks, 23.25 miles"].waitForExistence(timeout: slowTimeout))

        // There is no answer for this one
        app.buttons["Past Year"].tap()
        let failure = app.staticTexts["Can't load the leaderboard. Pull down to try again."]
        XCTAssert(failure.waitForExistence(timeout: slowTimeout))
    }

    func testShowsLogsOfGroup() throws {
        openGroup()
        app.buttons["Logs"].tap()
        XCTAssert(app.otherElements["Log 2"].waitForExistence(timeout: slowTimeout))
    }

    private let group: [String: Any] = [
        "id": 5, "group_name": "alumni", "group_title": "Alumni", "description": "Everybody who graduated.",
    ]

    private var members: [[String: Any]] {
        return [("andy", "Andy", "accepted"), ("sam", "Sam", "accepted"), ("nina", "Nina", "pending")].map {
            [
                "username": $0.0, "first": $0.1, "last": "Parks", "status": $0.2, "user": "user",
                "member_since": "Fri, 23 Dec 2016 00:00:00 GMT",
            ]
        }
    }

    private func miles(_ username: String, _ first: String, run: Double, bike: Double = 0) -> [String: Any] {
        return [
            "username": username, "first": first, "last": "Parks", "miles": run + bike, "miles_run": run,
            "miles_biked": bike, "miles_swam": 0, "miles_other": 0,
        ]
    }

    private func stub(_ path: String, _ json: [String: Any]) {
        apiStubs.server.get[path] = { _ in .ok(.json(json as AnyObject)) }
    }

    private func openGroup() {
        app.launch()
        signIn(app: app, username: "andy", password: "password")
        app.tabBars["Tab Bar"].buttons["Groups"].tap()
        app.staticTexts["Alumni"].tap()
        XCTAssert(app.buttons["Leaderboard"].waitForExistence(timeout: slowTimeout))
    }
}
