//
//  SignUpForm.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import Foundation

/**
 The values that somebody enters to sign up.
 */
struct SignUpForm {
    var username = ""
    var first = ""
    var last = ""
    var email = ""
    var password = ""
    var confirmPassword = ""
    var activationCode = ""
    var acceptedEula = false

    /**
     The first problem with the values, or nothing if they can be sent.
     */
    var error: String? {
        if !Validation.isUsername(username.trimmed) {
            return "Invalid Username Entered"
        } else if !Validation.isName(first.trimmed) {
            return "Invalid First Name Entered"
        } else if !Validation.isName(last.trimmed) {
            return "Invalid Last Name Entered"
        } else if !Validation.isEmail(email.trimmed) {
            return "Invalid Email Entered"
        } else if password.count < 8 {
            return "Invalid Password (Must Contain 8 or More Characters)"
        } else if password != confirmPassword {
            return "Confirm Password Must Match Password"
        } else if activationCode.trimmed.isEmpty {
            return "Activation Code Must Be Entered"
        } else if !acceptedEula {
            return "EULA Must Be Accepted"
        } else {
            return nil
        }
    }

    var user: User {
        let user = User()
        user.username = username.trimmed
        user.first = first.trimmed
        user.last = last.trimmed
        user.email = email.trimmed
        user.password = password
        user.activation_code = activationCode.trimmed
        return user
    }
}

extension String {
    fileprivate var trimmed: String {
        return trimmingCharacters(in: .whitespaces)
    }
}
