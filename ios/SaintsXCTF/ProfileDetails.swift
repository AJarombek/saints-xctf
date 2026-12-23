//
//  ProfileDetails.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import Foundation

/**
 The details of a user that can be changed on the profile details page.
 */
struct ProfileDetails: Equatable {
    var first: String
    var last: String
    var email: String
    var classYear: String
    var location: String
    var favoriteEvent: String
    var description: String

    init(_ user: User) {
        first = user.first ?? ""
        last = user.last ?? ""
        email = user.email ?? ""
        classYear = user.class_year.map(String.init) ?? ""
        location = user.location ?? ""
        favoriteEvent = user.favorite_event ?? ""
        description = user.user_description ?? ""
    }

    var firstError: String? {
        return Validation.isName(first) ? nil : "Invalid First Name Entered"
    }

    var lastError: String? {
        return Validation.isName(last) ? nil : "Invalid Last Name Entered"
    }

    var emailError: String? {
        return Validation.isEmail(email) ? nil : "Invalid Email Entered"
    }

    var classYearError: String? {
        return classYear.isEmpty || Int(classYear) != nil ? nil : "Invalid Class Year Entered"
    }

    var isValid: Bool {
        return firstError == nil && lastError == nil && emailError == nil && classYearError == nil
    }

    /**
     Get a copy of a user which has these details
     - parameters:
     - user: The user to copy
     */
    func applied(to user: User) -> User? {
        let changed = User(JSON: user.toJSON())
        changed?.first = first
        changed?.last = last
        changed?.email = email
        changed?.class_year = Int(classYear)
        changed?.location = location
        changed?.favorite_event = favoriteEvent
        changed?.user_description = description
        return changed
    }
}
