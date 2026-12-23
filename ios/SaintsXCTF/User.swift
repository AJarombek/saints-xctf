//
//  User.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 3/30/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import Foundation
import ObjectMapper

/**
 Class that represents a users in the application.  Users are stored in the MySQL database.
 - Important:
 ## Implements the following protocols:
 - Mappable: used to map an object to JSON
 - CustomStringConvertible: allows class instances to create a string representation of themself
 */
class User: NSObject, Mappable, NSSecureCoding {

    static let supportsSecureCoding = true

    var username: String!
    var first: String!
    var last: String!
    var email: String?
    var salt: String?
    var password: String?
    var profilepic: String?
    var profilepic_name: String?
    var user_description: String?
    var activation_code: String?
    var member_since: Date!
    var class_year: Int?
    var location: String?
    var favorite_event: String?
    var forgot_password: [String]?
    var flair: [String]?
    var notifications: [Notification]?
    var groups: [GroupInfo]?
    var statistics: [String: Double]!
    var last_signin: String?
    var week_start: String?
    var give_flair: String?

    /**
     Default initializer for a User object
     */
    override init() {
        username = ""
    }

    /**
     Required initializer for the NSCoder protocol.  NSCoding is used to persist app data on a device.
     The initializer declares how object fields are decoded.
     - parameters:
     - aDecoder: an NSCoder object which defines the NSCoding interface.
     Used in this method for decoding persisted data.
     */
    required init?(coder aDecoder: NSCoder) {
        username = aDecoder.decodeObject(of: NSString.self, forKey: "username") as String?
        first = aDecoder.decodeObject(of: NSString.self, forKey: "first") as String?
        last = aDecoder.decodeObject(of: NSString.self, forKey: "last") as String?
        email = aDecoder.decodeObject(of: NSString.self, forKey: "email") as String?
        profilepic = aDecoder.decodeObject(of: NSString.self, forKey: "profilepic") as String?
        profilepic_name = aDecoder.decodeObject(of: NSString.self, forKey: "profilepic_name") as String?
        user_description = aDecoder.decodeObject(of: NSString.self, forKey: "description") as String?
        activation_code = aDecoder.decodeObject(of: NSString.self, forKey: "activation_code") as String?
        member_since = aDecoder.decodeObject(of: NSDate.self, forKey: "member_since") as Date?
        // Older versions of the app saved the class year as a string
        let savedClassYear = aDecoder.decodeObject(of: [NSNumber.self, NSString.self], forKey: "class_year")
        class_year = (savedClassYear as? NSNumber)?.intValue ?? (savedClassYear as? String).flatMap { Int($0) }
        location = aDecoder.decodeObject(of: NSString.self, forKey: "location") as String?
        favorite_event = aDecoder.decodeObject(of: NSString.self, forKey: "favorite_event") as String?
        forgot_password = aDecoder.decodeArrayOfObjects(ofClass: NSString.self, forKey: "forgot_password") as [String]?
        flair = aDecoder.decodeArrayOfObjects(ofClass: NSString.self, forKey: "flair") as [String]?
        notifications = aDecoder.decodeArrayOfObjects(ofClass: Notification.self, forKey: "notifications")
        groups = aDecoder.decodeArrayOfObjects(ofClass: GroupInfo.self, forKey: "groups")
        statistics =
            aDecoder.decodeDictionary(
                withKeyClass: NSString.self, objectClass: NSNumber.self, forKey: "statistics"
            ) as? [String: Double]
        last_signin = aDecoder.decodeObject(of: NSString.self, forKey: "last_signin") as String?
        week_start = aDecoder.decodeObject(of: NSString.self, forKey: "week_start") as String?
        give_flair = aDecoder.decodeObject(of: NSString.self, forKey: "give_flair") as String?

        super.init()
    }

    /**
     Required initializer for the Mappable protocol
     - parameters:
     - map: JSON data is stored within this map
     */
    required init?(map: Map) {}

    // This class uses the CustomStringConvertible protocol.
    // The description will be printed whenever we try to print a User object
    override var description: String {
        return "User: (\(username!), \(first ?? ""), \(last ?? ""))"
    }

    /**
     Required function for the NSCoder protocol.  Encodes the object fields so they can be persisted.
     - parameters:
     - aCoder: an NSCoder object which defines the NSCoding interface.
     Used in this method for encoding data to be persisted.
     */
    func encode(with aCoder: NSCoder) {
        aCoder.encode(username, forKey: "username")
        aCoder.encode(first, forKey: "first")
        aCoder.encode(last, forKey: "last")
        aCoder.encode(email, forKey: "email")
        aCoder.encode(profilepic, forKey: "profilepic")
        aCoder.encode(profilepic_name, forKey: "profilepic_name")
        aCoder.encode(user_description, forKey: "description")
        aCoder.encode(activation_code, forKey: "activation_code")
        aCoder.encode(member_since, forKey: "member_since")
        aCoder.encode(class_year.map { NSNumber(value: $0) }, forKey: "class_year")
        aCoder.encode(location, forKey: "location")
        aCoder.encode(favorite_event, forKey: "favorite_event")
        aCoder.encode(forgot_password, forKey: "forgot_password")
        aCoder.encode(flair, forKey: "flair")
        aCoder.encode(notifications, forKey: "notifications")
        aCoder.encode(groups, forKey: "groups")
        aCoder.encode(statistics, forKey: "statistics")
        aCoder.encode(last_signin, forKey: "last_signin")
        aCoder.encode(week_start, forKey: "week_start")
        aCoder.encode(give_flair, forKey: "give_flair")
    }

    /**
     Required function for the Mappable protocol.  Defines how each member maps to and from JSON.
     - parameters:
     - map: JSON data is stored within this map
     */
    func mapping(map: Map) {
        username <- map["username"]
        first <- map["first"]
        last <- map["last"]
        email <- map["email"]
        salt <- map["salt"]
        password <- map["password"]
        profilepic <- map["profilepic"]
        profilepic_name <- map["profilepic_name"]
        user_description <- map["description"]
        activation_code <- map["activation_code"]
        member_since <- map["member_since"]
        class_year <- map["class_year"]
        location <- map["location"]
        favorite_event <- map["favorite_event"]
        forgot_password <- map["forgot_password"]
        flair <- map["flair"]
        notifications <- map["notifications"]
        groups <- map["groups"]
        statistics <- map["statistics"]
        last_signin <- map["last_signin"]
        week_start <- map["week_start"]
        give_flair <- map["give_flair"]
    }
}
