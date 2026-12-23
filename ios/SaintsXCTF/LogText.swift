//
//  LogText.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 The texts that describe a log in the log feed.
 */
extension Log {
    private static let dateFormatter = Dates.formatter("MMM dd, yyyy")

    var day: Date? {
        // The log feed has days, and a log that was just saved has a timestamp
        return Dates.day(date) ?? Dates.timestamp(date)
    }

    var fullName: String {
        return "\(first ?? "") \(last ?? "")"
    }

    var dateText: String {
        return day.map(Log.dateFormatter.string) ?? ""
    }

    /**
     The location, distance and time of the exercise, without the ones that are unknown
     */
    var details: [String] {
        var details: [String] = []

        if let location = location, !location.isEmpty {
            details.append("Location: \(location)")
        }

        if let distance = distance, distance != 0 {
            details.append("\(distance) \(metric ?? "miles")")
        }

        if let time = time, !Log.isZero(time) {
            let pace = pace ?? "0:00"
            details.append("\(Log.shorten(time)) (\(Log.isZero(pace) ? "0:00" : Log.shorten(pace))/mi)")
        }

        return details
    }

    private static func isZero(_ time: String) -> Bool {
        return time.allSatisfy { $0 == "0" || $0 == ":" }
    }

    /**
     Remove the zeros at the start of a time, for example "0:06:50" becomes "6:50"
     */
    private static func shorten(_ time: String) -> String {
        return String(time.drop { $0 == "0" || $0 == ":" })
    }
}

/**
 Users that are mentioned in a text, for example "@andy".
 */
enum Mentions {
    private static let scheme = "saintsxctf-user"

    /**
     Get a text in which the mentioned users are links.
     */
    static func linked(_ text: String) -> AttributedString {
        var linked = AttributedString(text)
        var rest = linked.startIndex..<linked.endIndex

        while let mention = linked[rest].range(of: "@[a-zA-Z0-9]+", options: .regularExpression) {
            let username = String(linked[mention].characters.dropFirst())
            linked[mention].link = URL(string: "\(scheme):\(username)")
            linked[mention].inlinePresentationIntent = .stronglyEmphasized
            rest = mention.upperBound..<linked.endIndex
        }

        return linked
    }

    /**
     Get the user that a link is for, or nothing if it's a link to somewhere else.
     */
    static func username(in url: URL) -> String? {
        return url.scheme == scheme ? String(url.absoluteString.dropFirst(scheme.count + 1)) : nil
    }
}
