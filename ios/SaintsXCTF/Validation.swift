//
//  Validation.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import Foundation

/**
 Checks for texts that users enter.
 */
enum Validation {

    static func isUsername(_ text: String) -> Bool {
        return matches(text, "^[a-zA-Z0-9]+$")
    }

    static func isName(_ text: String) -> Bool {
        return matches(text, "^[a-zA-Z\\-']+$")
    }

    static func isEmail(_ text: String) -> Bool {
        return matches(text, "^([a-zA-Z0-9_.-])+@([a-zA-Z0-9_.-])+\\.([a-zA-Z])+([a-zA-Z])+$")
    }

    private static func matches(_ text: String, _ regex: String) -> Bool {
        return text.range(of: regex, options: .regularExpression) != nil
    }
}
