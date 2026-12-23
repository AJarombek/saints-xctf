//
//  Leaderboard.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import Foundation

/**
 The members of a group in the order of how many miles they exercised.
 */
struct Leaderboard {

    /**
     The time in which the exercises were.  The raw values are the names in the API.
     */
    enum Interval: String, CaseIterable, Identifiable {
        case all
        case year
        case month
        case week

        var id: String {
            return rawValue
        }

        var title: String {
            switch self {
            case .all: return "All Time"
            case .year: return "Past Year"
            case .month: return "Past Month"
            case .week: return "Past Week"
            }
        }
    }

    struct Entry: Equatable {
        let username: String
        let name: String
        let miles: Double
    }

    let entries: [Entry]

    /**
     - parameters:
     - items: The miles of all the members
     - filter: The types of exercises to count
     */
    init(_ items: [LeaderboardItem], filter: ExerciseFilter) {
        entries =
            items
            .map { item in
                let miles =
                    (filter.run ? item.miles_run ?? 0 : 0)
                    + (filter.bike ? item.miles_biked ?? 0 : 0)
                    + (filter.swim ? item.miles_swam ?? 0 : 0)
                    + (filter.other ? item.miles_other ?? 0 : 0)
                let name = "\(item.first ?? "") \(item.last ?? "")"
                return Entry(username: item.username ?? "", name: name, miles: miles)
            }
            .sorted { ($1.miles, $0.name) < ($0.miles, $1.name) }
    }
}
