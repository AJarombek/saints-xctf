//
//  SignUpFormTests.swift
//  SaintsXCTFTests
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import XCTest

@testable import SaintsXCTF

/**
 Tests for the checks of the values to sign up.
 */
class SignUpFormTests: XCTestCase {
    private let form = SignUpForm(
        username: "andy ", first: "Andy", last: "O'Rivers", email: "andy@example.com", password: " password",
        confirmPassword: " password", activationCode: "abc123", acceptedEula: true)

    func testCorrectValues() {
        XCTAssertNil(form.error)
        XCTAssertEqual(form.user.username, "andy")
        XCTAssertEqual(form.user.activation_code, "abc123")

        // Signing in uses the password as it was entered
        XCTAssertEqual(form.user.password, " password")
    }

    func testWrongValues() {
        XCTAssertEqual(SignUpForm().error, "Invalid Username Entered")
        XCTAssertEqual(changed { $0.username = "andy!" }, "Invalid Username Entered")
        XCTAssertEqual(changed { $0.first = "" }, "Invalid First Name Entered")
        XCTAssertEqual(changed { $0.last = "Rivers2" }, "Invalid Last Name Entered")
        XCTAssertEqual(changed { $0.email = "andy" }, "Invalid Email Entered")
        XCTAssertEqual(changed { $0.password = "short" }, "Invalid Password (Must Contain 8 or More Characters)")
        XCTAssertEqual(changed { $0.confirmPassword = "password" }, "Confirm Password Must Match Password")
        XCTAssertEqual(changed { $0.activationCode = " " }, "Activation Code Must Be Entered")
        XCTAssertEqual(changed { $0.acceptedEula = false }, "EULA Must Be Accepted")
    }

    private func changed(_ change: (inout SignUpForm) -> Void) -> String? {
        var form = form
        change(&form)
        return form.error
    }
}
