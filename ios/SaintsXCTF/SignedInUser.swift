//
//  SignedInUser.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 8/13/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import UIKit
import os.log

/**
 Class with helper methods to save and remove the signed in user from the filesystem
 */
class SignedInUser: ObservableObject {

    static let shared = SignedInUser()

    static let logTag = OSLog(subsystem: "SaintsXCTF.App.SignedInUser", category: "SignedInUser")

    // Hold the user to be saved to the filesystem
    @Published private var user = User()

    static var user: User {
        get { shared.user }
        set { shared.user = newValue }
    }

    var isSignedIn: Bool {
        return !(user.username ?? "").isEmpty
    }

    // Get the url to the document directory where we will store the user object
    static let userArchiveURL: URL = {
        SignedInUser.getDocumentsDirectory().appendingPathComponent("user.archive")
    }()

    private init() {}

    /**
     Sign in the user that is saved in the filesystem, if there is one
     */
    static func restore() {
        guard let data = try? Data(contentsOf: SignedInUser.userArchiveURL) else {
            return
        }

        do {
            if let archivedUser = try NSKeyedUnarchiver.unarchivedObject(ofClass: User.self, from: data) {
                SignedInUser.user = archivedUser
            }
        } catch {
            os_log("Error getting Signed In User URL data", log: SignedInUser.logTag, type: .error)
        }
    }

    /**
     Get the directory in the filesystem to write the signed in user data to
     - returns: the filesystem URL to hold the user data
     */
    static func getDocumentsDirectory() -> URL {
        let paths = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)
        return paths[0]
    }

    /**
     Replace the signed in user with a newer version of the same user, and save it
     - parameters:
     - user: The user from the API, which has no groups
     */
    static func update(_ user: User) {
        user.groups = user.groups ?? SignedInUser.user.groups
        SignedInUser.user = user
        _ = saveUser()
    }

    /**
     Save the user to the filesystem
     - returns: `true` if the user was successfully saved, `false` otherwise
     */
    static func saveUser() -> Bool {
        os_log("Saving items to %@", log: SignedInUser.logTag, type: .debug, userArchiveURL.path)

        do {
            let data: Data = try NSKeyedArchiver.archivedData(
                withRootObject: SignedInUser.user,
                requiringSecureCoding: true)
            try data.write(to: SignedInUser.userArchiveURL, options: [.atomic, .completeFileProtection])
            return true
        } catch {
            os_log("Error saving Signed In User", log: SignedInUser.logTag, type: .debug)
            return false
        }
    }

    /**
     Remove the user from the filesystem
     - returns: `true` if there is no longer a saved user, `false` otherwise
     */
    static func removeUser() -> Bool {
        os_log("Removing user from storage", log: SignedInUser.logTag, type: .debug)

        user = User()
        try? FileManager.default.removeItem(at: userArchiveURL)

        return !FileManager.default.fileExists(atPath: userArchiveURL.path)
    }
}
