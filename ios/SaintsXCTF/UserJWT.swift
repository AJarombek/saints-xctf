//
//  UserJWT.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 4/21/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import Foundation
import Security
import os.log

/**
 Class with helper methods to save the JWT of the signed in user in the Keychain
 */
class UserJWT {
    
    static let logTag = OSLog(subsystem: "SaintsXCTF.App.UserJWT", category: "UserJWT")
    
    // The JWT of the signed in user, or an empty string
    static var jwt: String = ""
    
    // Identifies the JWT in the Keychain
    private static let item: [CFString: Any] = [
        kSecClass: kSecClassGenericPassword,
        kSecAttrService: "SaintsXCTF",
        kSecAttrAccount: "jwt"
    ]
    
    // Versions of the app before 2.3.0 saved the JWT in this file
    static let oldArchiveURL: URL = FileManager.default
        .urls(for: .documentDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("jwt.archive")
    
    /**
     On initialization, load the saved JWT
     */
    init() {
        UserJWT.moveOldArchive()
        
        var query = UserJWT.item
        query[kSecReturnData] = true
        
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        
        if status == errSecSuccess, let data = result as? Data {
            UserJWT.jwt = String(decoding: data, as: UTF8.self)
        } else if status != errSecItemNotFound {
            os_log("Error loading JWT: %d", log: UserJWT.logTag, type: .error, status)
        }
    }
    
    /**
     Move a JWT saved by an old version of the app to the Keychain, and delete the file it was in
     */
    private static func moveOldArchive() {
        guard let data = try? Data(contentsOf: oldArchiveURL) else {
            return
        }
        
        if let archivedJWT = try? NSKeyedUnarchiver.unarchivedObject(ofClass: NSString.self, from: data),
           archivedJWT.length > 0 {
            jwt = archivedJWT as String
            
            // Keep the file when saving fails, so that the user stays signed in
            guard saveJWT() else {
                return
            }
        }
        
        try? FileManager.default.removeItem(at: oldArchiveURL)
    }
    
    /**
     Save the JWT in the Keychain.  It can only be read on this device, while it's unlocked.
     - returns: `true` if the JWT was successfully saved, `false` otherwise
     */
    static func saveJWT() -> Bool {
        SecItemDelete(item as CFDictionary)
        
        var newItem = item
        newItem[kSecValueData] = Data(jwt.utf8)
        newItem[kSecAttrAccessible] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        
        let status = SecItemAdd(newItem as CFDictionary, nil)
        
        if status != errSecSuccess {
            os_log("Error saving JWT: %d", log: UserJWT.logTag, type: .error, status)
        }
        
        return status == errSecSuccess
    }
    
    /**
     Remove the JWT from the Keychain
     - returns: `true` if there is no longer a saved JWT, `false` otherwise
     */
    static func removeJWT() -> Bool {
        jwt = ""
        try? FileManager.default.removeItem(at: oldArchiveURL)
        
        let status = SecItemDelete(item as CFDictionary)
        return status == errSecSuccess || status == errSecItemNotFound
    }
}
