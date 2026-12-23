//
//  Environment.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 4/24/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import UIKit

enum Env {
    case local
    case localEmail
    case localUITestStub
    case development
    case production
}

class NetworkEnvironment {
    /**
     The port of the stubbed API.  UI tests set it with a launch argument.
     */
    static var stubPort: Int {
        let port = UserDefaults.standard.integer(forKey: "STUB_PORT")
        return port == 0 ? 9080 : port
    }

    var environment: Env {
        get {
            if ProcessInfo.processInfo.arguments.contains("UI_STUB_TESTING") {
                return .localUITestStub
            } else if ProcessInfo.processInfo.arguments.contains("UI_TESTING") {
                return .local
            } else {
                return .production
            }
        }
    }

    /**
     Get the type of a username or password field.  In UI tests it's a different one, because iOS covers the page with suggestions
     and an offer to save the password otherwise.
     */
    func credentialType(_ type: UITextContentType) -> UITextContentType {
        return environment == .localUITestStub ? .oneTimeCode : type
    }
}
