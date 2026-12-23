//
//  Utils.swift
//  SaintsXCTFUITests
//
//  Created by Andrew Jarombek on 5/23/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import Foundation
import XCTest

// Long enough for the simulators of GitHub Actions, which are much slower than a Mac
let slowTimeout: TimeInterval = 60

/**
 Wait for the page after the start screen, which is the sign in page or the home page.
 - parameters:
 - app: the running app
 */
func waitForFirstPage(app: XCUIApplication) {
    let deadline = Date().addingTimeInterval(slowTimeout)
    while !app.textFields["Username"].exists && !app.tabBars["Tab Bar"].exists && Date() < deadline {
        usleep(200_000)
    }
}

/**
 Sign out, unless no user is signed in.
 - parameters:
 - app: the running app
 */
func signOut(app: XCUIApplication) {
    waitForFirstPage(app: app)

    if app.tabBars["Tab Bar"].exists {
        app.tabBars["Tab Bar"].buttons["Sign Out"].tap()
        app.switches.firstMatch.tap()
    }

    XCTAssert(app.textFields["Username"].waitForExistence(timeout: slowTimeout))
}

/**
 Sign in, unless a user is already signed in.
 - parameters:
 - app: the running app
 - username: username to sign in with, by default from the environment of the tests
 - password: password to sign in with, by default from the environment of the tests
 */
func signIn(
    app: XCUIApplication,
    username: String = ProcessInfo.processInfo.environment["SAINTS_XCTF_TEST_USERNAME"] ?? "",
    password: String = ProcessInfo.processInfo.environment["SAINTS_XCTF_TEST_PASSWORD"] ?? ""
) {
    let homeTab = app.tabBars["Tab Bar"].buttons["Home"]

    waitForFirstPage(app: app)

    if app.textFields["Username"].exists {
        submitCredentials(app: app, username: username, password: password)
    }

    XCTAssert(homeTab.waitForExistence(timeout: slowTimeout))
}

/**
 Fill in the sign in form and send it.
 - parameters:
 - app: the running app, which shows the sign in page
 - username: username to sign in with
 - password: password to sign in with
 */
func submitCredentials(app: XCUIApplication, username: String, password: String) {
    let usernameTextField = app.textFields["Username"]
    let passwordSecureTextField = app.secureTextFields["Password"]

    usernameTextField.tap()
    usernameTextField.typeText(username)

    passwordSecureTextField.tap()
    passwordSecureTextField.typeText(password)

    // Close the keyboard, since it can cover the button
    app.toolbars.buttons["Done"].tap()
    app.staticTexts["Log In"].tap()
}
