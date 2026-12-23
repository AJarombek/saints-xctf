//
//  EditProfileUIStubTests.swift
//  SaintsXCTFUITests
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import Swifter
import XCTest

/**
 Tests for the pages where users change their profile and file reports, with a stubbed API.
 */
class EditProfileUIStubTests: XCTestCase {

    let apiStubs = Stubs()
    lazy var app = XCUIApplication()

    // The user that the app sent to the API
    var savedUser: [String: Any]?

    override func setUpWithError() throws {
        try apiStubs.start()
        app.launchArguments += Stubs.launchArguments
        continueAfterFailure = false

        apiStubs.stubRequest(path: "/v2/log_feed/all/all/25/0", jsonData: LogFeedStubs().pageOneData)
        stubSavedUser()
        app.launch()
        signIn(app: app, username: "andy", password: "password")
        app.tabBars["Tab Bar"].buttons["Profile"].tap()
    }

    override func tearDownWithError() throws {
        apiStubs.stop()
    }

    func testChangeDetails() throws {
        openEditPage("Details")
        XCTAssertEqual(app.textFields["Class Year"].value as? String, "2017")

        // Without changes there's nothing to save
        app.buttons["Save"].tap()
        XCTAssert(app.navigationBars["Edit Profile"].waitForExistence(timeout: slowTimeout))
        XCTAssertNil(savedUser)

        app.staticTexts["Details"].tap()
        replaceText(in: "First Name", with: "4ndy")
        app.buttons["Save"].tap()
        XCTAssert(app.staticTexts["Invalid First Name Entered"].waitForExistence(timeout: slowTimeout))

        replaceText(in: "First Name", with: "Drew")
        app.buttons["Save"].tap()
        XCTAssert(app.navigationBars["Edit Profile"].waitForExistence(timeout: slowTimeout))
        XCTAssertEqual(savedUser?["first"] as? String, "Drew")
        XCTAssertEqual(savedUser?["last"] as? String, "Rivers")
        XCTAssertEqual(savedUser?["class_year"] as? Int, 2017)

        app.navigationBars.buttons.firstMatch.tap()
        XCTAssert(app.staticTexts["Drew Rivers"].waitForExistence(timeout: slowTimeout))
    }

    func testShowsThatSavingDetailsFails() throws {
        apiStubs.server.put["/v2/users/andy"] = { _ in .internalServerError }
        openEditPage("Details")
        replaceText(in: "Location", with: "Boston, MA")
        app.buttons["Save"].tap()

        let alert = app.alerts["Failed to Update Profile Details"]
        XCTAssert(alert.waitForExistence(timeout: slowTimeout))
        alert.buttons["OK"].tap()
        XCTAssertEqual(app.textFields["Location"].value as? String, "Boston, MA")
    }

    func testUploadProfilePicture() throws {
        var contentType: String?
        var picture: [UInt8] = []
        apiStubs.fnServer.post["/uasset/signed-url/user"] = { request in
            let body = try? JSONSerialization.jsonObject(with: Data(request.body)) as? [String: String]
            contentType = body?["contentType"]
            let upload = ["uploadUrl": "http://localhost:\(Stubs.port + 2)/upload", "key": "dev/profile/andy/123.jpg"]
            return .ok(.json(upload as AnyObject))
        }
        apiStubs.fnServer.put["/upload"] = { request in
            picture = request.body
            return .ok(.text(""))
        }

        openEditPage("Profile Picture")
        XCTAssertFalse(app.buttons["Save"].isEnabled)
        app.buttons["Choose a Photo"].tap()

        let photo = app.images.matching(NSPredicate(format: "label BEGINSWITH 'Photo'")).firstMatch
        XCTAssert(photo.waitForExistence(timeout: slowTimeout))
        photo.tap()

        let saveIsEnabled = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "enabled == true"), object: app.buttons["Save"])
        wait(for: [saveIsEnabled], timeout: slowTimeout)
        app.buttons["Save"].tap()

        XCTAssert(app.navigationBars["Edit Profile"].waitForExistence(timeout: slowTimeout))
        XCTAssertEqual(contentType, "image/jpeg")
        XCTAssertEqual(Array(picture.prefix(3)), [0xFF, 0xD8, 0xFF], "The picture isn't a JPEG")
        XCTAssertEqual(savedUser?["profilepic_name"] as? String, "123.jpg")
    }

    func testFileReport() throws {
        var report: String?
        apiStubs.fnServer.post["/email/report"] = { request in
            let body = try? JSONSerialization.jsonObject(with: Data(request.body)) as? [String: String]
            report = body?["report"]
            return .ok(.json(["result": true] as AnyObject))
        }

        app.buttons["File Report"].tap()
        XCTAssert(app.textViews["Report"].waitForExistence(timeout: slowTimeout))
        XCTAssertFalse(app.buttons["Submit"].isEnabled)

        app.textViews["Report"].tap()
        app.textViews["Report"].typeText("The calendar is great")
        app.buttons["Submit"].tap()

        let alert = app.alerts["Report Submitted"]
        XCTAssert(alert.waitForExistence(timeout: slowTimeout))
        alert.buttons["Continue"].tap()
        XCTAssert(app.staticTexts["@andy"].waitForExistence(timeout: slowTimeout))
        XCTAssertEqual(report, "The calendar is great")
    }

    /**
     Answer with the user that the app sends, like the API does
     */
    private func stubSavedUser() {
        apiStubs.server.put["/v2/users/andy"] = { request in
            self.savedUser = try? JSONSerialization.jsonObject(with: Data(request.body)) as? [String: Any]
            return .ok(.json(["updated": true, "user": self.savedUser ?? [:]] as AnyObject))
        }
    }

    private func openEditPage(_ name: String) {
        app.buttons["Edit Profile"].tap()
        XCTAssert(app.staticTexts[name].waitForExistence(timeout: slowTimeout))
        app.staticTexts[name].tap()
    }

    private func replaceText(in name: String, with text: String) {
        let field = app.textFields[name]
        XCTAssert(field.waitForExistence(timeout: slowTimeout))
        let oldText = field.value as? String ?? ""

        // Tap behind the end of the text, so everything before the cursor can be deleted
        field.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.5)).tap()
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: oldText.count) + text)
    }
}
