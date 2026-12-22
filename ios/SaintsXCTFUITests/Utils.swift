//
//  Utils.swift
//  SaintsXCTFUITests
//
//  Created by Andrew Jarombek on 5/23/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import Foundation
import XCTest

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
    let usernameTextField = app.textFields["Username"]
    let passwordSecureTextField = app.secureTextFields["Password"]
    let homeTab = app.tabBars["Tab Bar"].buttons["Home"]
    
    // The app shows its start screen for two seconds, and then the sign in page or the home page
    let deadline = Date().addingTimeInterval(15)
    while !usernameTextField.exists && !homeTab.exists && Date() < deadline {
        usleep(200_000)
    }
    
    if usernameTextField.exists {
        usernameTextField.tap()
        usernameTextField.typeText(username)
        
        passwordSecureTextField.tap()
        passwordSecureTextField.typeText(password)
        
        // Close the keyboard, since it can cover the button
        app.toolbars.buttons["Done"].tap()
        app.staticTexts["Log In"].tap()
    }
    
    XCTAssert(homeTab.waitForExistence(timeout: 10))
}
