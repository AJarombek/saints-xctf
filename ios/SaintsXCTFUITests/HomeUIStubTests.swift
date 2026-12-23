//
//  HomeUIStubTests.swift
//  SaintsXCTFUITests
//
//  Created by Andrew Jarombek on 5/26/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import XCTest

class HomeUIStubTests: XCTestCase {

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

    func testSignInShowsThatTheServiceIsUnreachable() throws {
        apiStubs.authServer.stop()
        app.launch()
        signOut(app: app)
        submitCredentials(app: app, username: "andy", password: "password")

        let error = NSPredicate(format: "value BEGINSWITH %@", "Can't reach SaintsXCTF")
        XCTAssert(app.textViews.matching(error).firstMatch.waitForExistence(timeout: slowTimeout))
        XCTAssert(app.buttons["Log In"].isEnabled)

        // The credentials are right, but the API doesn't answer
        try apiStubs.authServer.start(9081, priority: .userInitiated)
        apiStubs.server.stop()
        app.staticTexts["Log In"].tap()
        XCTAssert(app.textViews.matching(error).firstMatch.waitForExistence(timeout: slowTimeout))
    }

    func testDisplaysLogs() throws {
        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        app.launch()
        signIn(app: app, username: "andy", password: "password")

        let logTableView = app.tables.matching(identifier: "LogTableView")

        let logCell0 = logTableView.cells.element(matching: .cell, identifier: "LogCell0")
        XCTAssert(logCell0.waitForExistence(timeout: slowTimeout))

        let logCell0Name: XCUIElement = logCell0.textViews["NameLabel"]
        XCTAssertEqual(logCell0Name.value as! String, "Central Park Trails")

        let logCell1 = logTableView.cells.element(matching: .cell, identifier: "LogCell1")
        XCTAssert(logCell1.exists)

        // The buttons to edit and delete a log don't cover its date
        XCTAssertLessThanOrEqual(
            logCell0.textViews["DateLabel"].frame.maxX, logCell0.buttons["EditButton"].frame.minX
        )
    }

    func testAbleToViewProfileFromLog() throws {
        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        app.launch()
        signIn(app: app, username: "andy", password: "password")

        let logTableView = app.tables.matching(identifier: "LogTableView")
        let logCell = logTableView.cells.firstMatch
        let nameLabel = logCell.textViews.element(matching: .textView, identifier: "NameLabel")
        XCTAssert(nameLabel.waitForExistence(timeout: slowTimeout))
    }
}
