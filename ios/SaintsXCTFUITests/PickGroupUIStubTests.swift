//
//  PickGroupUIStubTests.swift
//  SaintsXCTFUITests
//
//  UI tests for joining and leaving teams and groups, with a stubbed API
//

import Swifter
import XCTest

class PickGroupUIStubTests: XCTestCase {

    let apiStubs = Stubs()

    lazy var app = XCUIApplication()

    // The changes that the app sent to the API
    var changes: [String: Any]?

    override func setUpWithError() throws {
        try apiStubs.start()
        app.launchArguments += ["UI_STUB_TESTING"]
        continueAfterFailure = false

        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        stub(
            path: "/v2/users/groups/andy",
            json: #"{"groups": [{"group_name": "alumni", "group_title": "Alumni", "status": "accepted"}]}"#)
        stub(
            path: "/v2/teams",
            json: """
                {"teams": [
                    {"name": "saintsxctf", "title": "SaintsXCTF"},
                    {"name": "friends", "title": "Friends"}
                ]}
                """)
        stub(
            path: "/v2/teams/groups/saintsxctf",
            json: """
                {"team_groups": [
                    {"group_name": "alumni", "group_title": "Alumni"},
                    {"group_name": "mensxc", "group_title": "Men's Cross Country"}
                ]}
                """)
        stub(
            path: "/v2/users/memberships/andy",
            json: """
                {"memberships": [{
                    "team_name": "saintsxctf", "title": "SaintsXCTF", "status": "accepted", "user": "user",
                    "groups": [{"group_name": "alumni", "group_title": "Alumni", "status": "accepted", "user": "user"}]
                }]}
                """)
    }

    override func tearDownWithError() throws {
        apiStubs.stop()
    }

    func testJoinAndLeave() throws {
        stubSave(response: .ok(.json(["updated": true] as AnyObject)))
        openGroups()

        XCTAssertFalse(app.buttons["Save"].isEnabled)
        XCTAssert(row("Alumni").isSelected)

        row("Alumni").tap()
        row("Men's Cross Country").tap()
        row("Friends").tap()
        XCTAssertEqual(row("Friends").value as? String, "Joining")
        XCTAssertEqual(row("Alumni").value as? String, "Leaving")
        app.buttons["Save"].tap()

        XCTAssert(app.navigationBars["Edit Profile"].waitForExistence(timeout: 5))
        XCTAssertEqual(changes?["teams_joined"] as? [String], ["friends"])
        XCTAssertEqual(changes?["teams_left"] as? [String], [])
        XCTAssertEqual(
            changes?["groups_joined"] as? [[String: String]], [["team_name": "saintsxctf", "group_name": "mensxc"]])
        XCTAssertEqual(
            changes?["groups_left"] as? [[String: String]], [["team_name": "saintsxctf", "group_name": "alumni"]])
    }

    func testLeavingATeamLeavesItsGroups() throws {
        stubSave(response: .ok(.json(["updated": true] as AnyObject)))
        openGroups()
        row("SaintsXCTF").tap()
        XCTAssertEqual(row("Alumni").value as? String, "Leaving")

        // A group needs its team
        row("Alumni").tap()
        XCTAssert(row("SaintsXCTF").isSelected)
        XCTAssertFalse(app.buttons["Save"].isEnabled)
    }

    func testShowsThatSavingFails() throws {
        stubSave(response: .internalServerError)
        openGroups()
        row("Friends").tap()
        app.buttons["Save"].tap()

        let alert = app.alerts["Your groups aren't saved"]
        XCTAssert(alert.waitForExistence(timeout: 5))
        alert.buttons["OK"].tap()
        XCTAssert(app.buttons["Save"].isEnabled)
    }

    private func stub(path: String, json: String) {
        apiStubs.stubRequest(path: path, jsonData: Data(json.utf8))
    }

    private func stubSave(response: HttpResponse) {
        apiStubs.server.put["/v2/users/memberships/andy"] = { request in
            self.changes = try? JSONSerialization.jsonObject(with: Data(request.body)) as? [String: Any]
            return response
        }
    }

    private func row(_ name: String) -> XCUIElement {
        return app.buttons[name]
    }

    private func openGroups() {
        app.launch()
        signIn(app: app, username: "andy", password: "password")
        app.tabBars["Tab Bar"].buttons["Profile"].tap()
        app.otherElements["editProfile"].tap()
        XCTAssert(app.staticTexts["Groups"].waitForExistence(timeout: 5))
        app.staticTexts["Groups"].tap()
        XCTAssert(row("Men's Cross Country").waitForExistence(timeout: 10))
        let loaded = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "value == %@", "Member"), object: row("Alumni"))
        wait(for: [loaded], timeout: slowTimeout)
    }
}
