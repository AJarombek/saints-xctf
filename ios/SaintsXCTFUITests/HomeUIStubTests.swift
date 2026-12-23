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
        app.launchArguments += Stubs.launchArguments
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

        let error = NSPredicate(format: "label BEGINSWITH %@", "Can't reach SaintsXCTF")
        XCTAssert(app.staticTexts.matching(error).firstMatch.waitForExistence(timeout: slowTimeout))
        XCTAssert(app.buttons["Log In"].isEnabled)

        // The credentials are right, but the API doesn't answer
        try apiStubs.authServer.start(Stubs.port + 1, priority: .userInitiated)
        apiStubs.server.stop()
        app.buttons["Log In"].tap()
        XCTAssert(app.staticTexts.matching(error).firstMatch.waitForExistence(timeout: slowTimeout))
    }

    func testExpiredSessionShowsSignInPage() throws {
        openLogs()
        apiStubs.server.get["/v2/log_feed/user/andy/25/0"] = { _ in .raw(401, "Unauthorized", nil, nil) }
        app.tabBars["Tab Bar"].buttons["Profile"].tap()
        app.buttons["Logs"].tap()
        XCTAssert(app.textFields["Username"].waitForExistence(timeout: slowTimeout))
        XCTAssertFalse(app.tabBars["Tab Bar"].exists)

        app.launch()
        XCTAssert(app.textFields["Username"].waitForExistence(timeout: slowTimeout))
    }

    func testStaysSignedIn() throws {
        openLogs()
        app.launch()
        XCTAssert(app.otherElements["Log 2"].waitForExistence(timeout: slowTimeout))
    }

    func testSignOut() throws {
        openLogs()
        signOut(app: app)
        app.launch()
        XCTAssert(app.textFields["Username"].waitForExistence(timeout: slowTimeout))
    }

    func testDisplaysLogs() throws {
        openLogs()

        let ownLog = app.otherElements["Log 2"]
        XCTAssert(ownLog.staticTexts["Central Park Trails"].exists)
        XCTAssert(ownLog.staticTexts["May 26, 2021"].exists)
        XCTAssert(ownLog.staticTexts["36:32 (6:50/mi)"].exists)
        XCTAssert(ownLog.buttons["Edit Log"].exists)

        // Users can only change their own logs
        let otherLog = app.otherElements["Log 1"]
        XCTAssert(otherLog.buttons["Sam Carter"].exists)
        XCTAssertFalse(otherLog.buttons["Edit Log"].exists)
        XCTAssertFalse(otherLog.buttons["Delete Log"].exists)
    }

    func testUserWithoutLogs() throws {
        apiStubs.server.get["/v2/log_feed/user/andy/25/0"] = { _ in
            .ok(.json(["logs": [], "pages": 0] as AnyObject))
        }
        openLogs()
        app.tabBars["Tab Bar"].buttons["Profile"].tap()
        app.buttons["Logs"].tap()
        XCTAssert(app.staticTexts["No logs yet"].waitForExistence(timeout: slowTimeout))
    }

    func testLoadsMoreLogs() throws {
        apiStubs.server.get["/v2/log_feed/all/all/25/:offset"] = { request in
            let offset = Int(request.params[":offset"] ?? "") ?? 0
            let count = offset == 0 ? 25 : 3
            return .ok(.data(LogFeedStubs().page(from: 100 - offset, count: count), contentType: "application/json"))
        }
        app.launch()
        signIn(app: app, username: "andy", password: "password")
        XCTAssert(app.otherElements["Log 100"].waitForExistence(timeout: slowTimeout))

        let lastLog = app.otherElements["Log 73"]
        for _ in 0..<20 where !lastLog.exists {
            app.swipeUp(velocity: .fast)
        }
        XCTAssert(lastLog.exists)
    }

    func testDeleteLog() throws {
        apiStubs.server.delete["/v2/logs/soft/2"] = { _ in .internalServerError }
        openLogs()
        let log = app.otherElements["Log 2"]
        log.buttons["Delete Log"].tap()
        app.alerts["Delete Log"].buttons["Cancel"].tap()

        log.buttons["Delete Log"].tap()
        app.alerts["Delete Log"].buttons["Delete"].tap()
        let failure = app.alerts["Failed to Delete Log"]
        XCTAssert(failure.waitForExistence(timeout: slowTimeout))
        failure.buttons["OK"].tap()
        XCTAssert(log.exists)

        apiStubs.server.delete["/v2/logs/soft/2"] = { _ in .ok(.text("")) }
        log.buttons["Delete Log"].tap()
        app.alerts["Delete Log"].buttons["Delete"].tap()
        XCTAssert(log.waitForNonExistence(timeout: slowTimeout))
        XCTAssert(app.otherElements["Log 1"].exists)
    }

    func testEditLog() throws {
        apiStubs.server.put["/v2/logs/2"] = { request in
            var log = try? JSONSerialization.jsonObject(with: Data(request.body)) as? [String: Any]
            // The API sends the date of a saved log in this format
            log?["date"] = "Wed, 26 May 2021 00:00:00 GMT"
            return .ok(.json(["updated": true, "log": log ?? [:]] as AnyObject))
        }
        openLogs()
        app.otherElements["Log 2"].buttons["Edit Log"].tap()

        let name = app.textFields["Name Field"]
        XCTAssert(name.waitForExistence(timeout: slowTimeout))
        XCTAssertEqual(name.value as? String, "Central Park Trails")
        XCTAssertEqual(app.textFields["Time Field"].value as? String, "0:36:32")
        name.tap()
        name.typeText(" Again")
        app.swipeUp()
        app.buttons["Update"].tap()

        let alert = app.alerts["Exercise log updated!"]
        XCTAssert(alert.waitForExistence(timeout: slowTimeout))
        alert.buttons["Continue"].tap()
        app.navigationBars.buttons.firstMatch.tap()

        let log = app.otherElements["Log 2"]
        XCTAssert(log.waitForExistence(timeout: slowTimeout))
        let changedName = log.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Again'")).firstMatch
        XCTAssert(changedName.waitForExistence(timeout: slowTimeout))
        XCTAssert(log.staticTexts["May 26, 2021"].exists)
    }

    func testComment() throws {
        var sent: [String: Any]?
        apiStubs.server.post["/v2/comments/"] = { request in
            sent = try? JSONSerialization.jsonObject(with: Data(request.body)) as? [String: Any]
            var comment = sent ?? [:]
            comment["time"] = "Wed, 23 Dec 2026 15:00:00 GMT"
            return .ok(.json(["added": true, "comment": comment] as AnyObject))
        }
        openLogs()
        app.otherElements["Log 1"].buttons["Comments (1)"].tap()
        XCTAssert(app.staticTexts["Nina Parks"].waitForExistence(timeout: slowTimeout))
        XCTAssertFalse(app.buttons["Send Comment"].isEnabled)

        app.textFields["Comment"].tap()
        app.textFields["Comment"].typeText("Great job")
        app.buttons["Send Comment"].tap()
        XCTAssert(app.staticTexts["Great job"].waitForExistence(timeout: slowTimeout))
        XCTAssertEqual(sent?["content"] as? String, "Great job")
        XCTAssertEqual(sent?["log_id"] as? Int, 1)

        app.navigationBars.buttons.firstMatch.tap()
        XCTAssert(app.otherElements["Log 1"].buttons["Comments (2)"].waitForExistence(timeout: slowTimeout))
    }

    func testAbleToViewProfileFromLog() throws {
        apiStubs.stubRequest(path: "/v2/users/sam", jsonData: UserStubs().samData)
        openLogs()
        app.otherElements["Log 1"].buttons["Sam Carter"].tap()
        XCTAssert(app.staticTexts["@sam"].waitForExistence(timeout: slowTimeout))
        XCTAssert(app.staticTexts["Class Year: 2017"].exists)
        XCTAssertFalse(app.buttons["Edit Profile"].exists)

        app.navigationBars.buttons.firstMatch.tap()
        app.links["@sam"].tap()
        XCTAssert(app.buttons["Weekly Graph"].waitForExistence(timeout: slowTimeout))
    }

    func testMentionOfAnUnknownUser() throws {
        openLogs()
        app.links["@nobody"].tap()
        XCTAssert(app.staticTexts["Can't load the profile of @nobody."].waitForExistence(timeout: slowTimeout))
    }

    private func openLogs() {
        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        app.launch()
        signIn(app: app, username: "andy", password: "password")
        XCTAssert(app.otherElements["Log 2"].waitForExistence(timeout: slowTimeout))
    }
}
