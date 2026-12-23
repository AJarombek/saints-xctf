//
//  WeeklyMileage.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import Foundation

/**
 The miles that a user exercised in a week.
 */
struct WeeklyMileage: Equatable {
    static let weeks = 10

    let start: Date
    var miles = 0.0

    // How the exercises of the week felt on average, from 1 to 10
    var feel: Int?

    /**
     Get the first day of the oldest week in the graph.
     */
    static func firstDay(today: Date, startsOnSunday: Bool) -> Date {
        return Dates.add(
            days: (1 - weeks) * 7, to: Dates.startOfWeek(today, startsOnSunday: startsOnSunday))
    }

    /**
     Add up the activities of every week.
     - parameters:
     - activities: The activities in the ten weeks
     - firstDay: First day of the oldest week
     */
    static func weeks(of activities: [RangeView], from firstDay: Date) -> [WeeklyMileage] {
        let activitiesByWeek = Dictionary(grouping: activities) { activity in
            activity.day.map { Dates.days(from: firstDay, to: $0) / 7 } ?? -1
        }

        return (0..<weeks).map { week in
            let activities = activitiesByWeek[week] ?? []

            return WeeklyMileage(
                start: Dates.add(days: week * 7, to: firstDay),
                miles: activities.reduce(0) { $0 + $1.miles },
                feel: activities.isEmpty ? nil : activities.reduce(0) { $0 + $1.feel } / activities.count
            )
        }
    }
}
