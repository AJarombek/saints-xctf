//
//  NewLog.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 9/2/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import SwiftUI

class ExerciseLog: ObservableObject {
    @Published var id: Int? = nil
    @Published var name = ""
    @Published var location = ""
    var date = Date()
    @Published var exerciseType = ExerciseType.run
    @Published var distance = ""
    @Published var metric = Metric.miles
    @Published var time = ""
    @Published var feel = 6.0
    @Published var description = ""

    init() {}

    /**
     Fill in the form with an existing log
     */
    init(_ log: Log) {
        id = log.log_id
        name = log.name ?? ""
        location = log.location ?? ""
        date = log.day.flatMap { ExerciseLog.dayFormatter.date(from: Dates.string(day: $0)) } ?? Date()
        exerciseType = log.type.flatMap(ExerciseType.init) ?? .run
        distance = log.distance.map { String($0) } ?? ""
        metric = log.metric.flatMap(Metric.init) ?? .miles
        time = log.time ?? ""
        feel = Double(log.feel ?? 6)
        description = log.log_description ?? ""
    }

    // The date picker shows days in the time zone of the user
    private static let dayFormatter = Dates.formatter("yyyy-MM-dd", timeZone: .current)

    func reset() {
        name = ""
        location = ""
        date = Date()
        exerciseType = ExerciseType.run
        distance = ""
        metric = Metric.miles
        time = ""
        feel = 6.0
        description = ""
    }
}
