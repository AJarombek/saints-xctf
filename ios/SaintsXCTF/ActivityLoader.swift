//
//  ActivityLoader.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Loads the miles that a user exercised on every day of a period.
 */
class ActivityLoader: ObservableObject {
    @Published private(set) var activities: [RangeView] = []

    // Changes with every request, so a slow answer can't replace the answer of a newer request
    private var latestRequest = 0

    func load(user: User, filter: ExerciseFilter, from start: Date, to end: Date) {
        latestRequest += 1
        let request = latestRequest
        activities = []

        // Without a type of exercise there's nothing to ask the API for
        guard !filter.code.isEmpty else {
            return
        }

        APIClient.rangeViewGetRequest(
            withParamType: "user",
            sortParam: user.username,
            filter: filter.code,
            start: Dates.string(day: start),
            end: Dates.string(day: end),
            fromController: nil
        ) { activities in
            if request == self.latestRequest {
                self.activities = activities
            }
        }
    }
}
