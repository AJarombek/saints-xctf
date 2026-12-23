//
//  SignUpUIStubTests.swift
//  SaintsXCTFUITests
//
//  UI tests for signing up, with a stubbed API
//

import XCTest

class SignUpUIStubTests: XCTestCase {

    let apiStubs = Stubs()

    lazy var app = XCUIApplication()

    override func setUpWithError() throws {
        try apiStubs.start()
        app.launchArguments += Stubs.launchArguments
        continueAfterFailure = false

        app.launch()
        signOut(app: app)
        app.buttons["Sign Up"].tap()
    }

    override func tearDownWithError() throws {
        apiStubs.stop()
    }

    func testSignUpSuccess() throws {
        var sent: [String: Any]?
        apiStubs.server.post["/v2/users/"] = { request in
            sent = try? JSONSerialization.jsonObject(with: Data(request.body)) as? [String: Any]
            return .ok(.data(UserStubs().andyData, contentType: "application/json"))
        }
        fillAndSubmitForm()

        XCTAssert(app.staticTexts["Welcome to SaintsXCTF!"].waitForExistence(timeout: slowTimeout))
        XCTAssertEqual(sent?["username"] as? String, "andy")
        XCTAssertEqual(sent?["password"] as? String, "password1")
        XCTAssertEqual(sent?["activation_code"] as? String, "abc123")

        app.buttons["Log In"].firstMatch.tap()
        XCTAssert(app.buttons["Sign Up"].waitForExistence(timeout: slowTimeout))
    }

    func testSignUpShowsTheErrorOfTheAPI() throws {
        let error = "The activation code is invalid or expired."
        apiStubs.stubRequest(
            path: "/v2/users/",
            jsonData: Data("{\"added\": false, \"error\": \"\(error)\"}".utf8),
            verb: .post,
            status: .badRequest
        )
        fillAndSubmitForm()

        XCTAssert(app.staticTexts[error].waitForExistence(timeout: slowTimeout))
        app.alerts.buttons["OK"].tap()
        XCTAssertEqual(app.textFields["First Name"].value as? String, "Andy")
    }

    func testCancel() throws {
        app.buttons["Submit"].tap()
        XCTAssert(app.staticTexts["Invalid Username Entered"].waitForExistence(timeout: slowTimeout))
        app.alerts.buttons["OK"].tap()
        app.buttons["Cancel"].tap()
        XCTAssert(app.buttons["Log In"].waitForExistence(timeout: slowTimeout))
    }

    private func fillAndSubmitForm() {
        let fields = [
            ("Username", "andy"), ("First Name", "Andy"), ("Last Name", "Rivers"), ("Email", "andy@example.com"),
            ("Password", "password1"), ("Confirm Password", "password1"), ("Activation Code", "abc123"),
        ]
        XCTAssert(app.textFields["First Name"].waitForExistence(timeout: slowTimeout))

        for (name, value) in fields {
            let query = name.contains("Password") ? app.secureTextFields : app.textFields
            // The sign in page below the sheet also has fields for the username and password
            let fields = query.matching(identifier: name).allElementsBoundByIndex
            var field = fields.first { $0.isHittable }

            // The last field can be below the keyboard
            for _ in 0..<3 where field == nil {
                app.swipeUp(velocity: .slow)
                field = fields.first { $0.isHittable }
            }

            XCTAssertNotNil(field, "Can't find \(name)")
            field?.tap()
            field?.typeText(value)
        }

        app.swipeUp()
        let eula = app.switches["I have read and agree to the SaintsXCTF EULA"]
        eula.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)).tap()
        app.buttons["Submit"].tap()
    }
}
