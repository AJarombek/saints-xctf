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
        app.launchArguments += ["UI_STUB_TESTING"]
        continueAfterFailure = false
        
        app.launch()
        signOut(app: app)
        app.staticTexts["Sign Up"].tap()
    }

    override func tearDownWithError() throws {
        apiStubs.stop()
    }

    func testSignUpSuccess() throws {
        apiStubs.stubRequest(path: "/v2/users/", jsonData: UserStubs().andyData, verb: .post)
        fillAndSubmitForm()
        
        XCTAssert(app.staticTexts["Welcome to SaintsXCTF!"].waitForExistence(timeout: 5))
        onTopPage(app.buttons, "Log In").tap()
        
        sleep(1)
        XCTAssert(onTopPage(app.buttons, "Sign Up").isHittable)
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
        
        let message = app.textViews.containing(NSPredicate(format: "value == %@", error)).firstMatch
        XCTAssert(message.waitForExistence(timeout: 5) || app.textViews[error].exists)
        XCTAssert(onTopPage(app.buttons, "Submit").isHittable)
    }
    
    /**
     The app keeps earlier pages under the current one, and they can have elements with the same name
     */
    private func onTopPage(_ query: XCUIElementQuery, _ name: String) -> XCUIElement {
        let elements = query.matching(NSPredicate(format: "label == %@ OR placeholderValue == %@", name, name))
        return elements.allElementsBoundByIndex.first { $0.isHittable } ?? elements.firstMatch
    }
    
    private func fillAndSubmitForm() {
        XCTAssert(app.textFields["Activation Code"].waitForExistence(timeout: 5))
        
        // Wait until the page has moved into place
        sleep(1)
        
        let fields = [
            ("Username", "andy"), ("First Name", "Andy"), ("Last Name", "Jarombek"), ("Email", "andy@example.com"),
            ("Password", "password1"), ("Confirm Password", "password1"), ("Activation Code", "abc123")
        ]
        
        for (name, value) in fields {
            let field = onTopPage(name.contains("Password") ? app.secureTextFields : app.textFields, name)
            field.tap()
            field.typeText(value)
        }
        
        app.toolbars.buttons["Done"].tap()
        app.switches.allElementsBoundByIndex.first { $0.isHittable }?.tap()
        onTopPage(app.buttons, "Submit").tap()
    }
}
