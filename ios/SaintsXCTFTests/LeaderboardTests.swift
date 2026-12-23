//
//  LeaderboardTests.swift
//  SaintsXCTFTests
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import XCTest

@testable import SaintsXCTF

/**
 Tests for the order of the members in a leaderboard.
 */
class LeaderboardTests: XCTestCase {
    private let andy = LeaderboardItem(JSON: [
        "username": "andy", "first": "Andy", "last": "Rivers", "miles_run": 100.25, "miles_biked": 60.0,
        "miles_swam": 1.5, "miles_other": 2.0,
    ])!
    private let sam = LeaderboardItem(JSON: [
        "username": "sam", "first": "Sam", "last": "Carter", "miles_run": 120.0, "miles_biked": 0.0,
        "miles_swam": 0.0, "miles_other": 0.0,
    ])!

    func testMostMilesFirst() {
        let entries = Leaderboard([andy, sam], filter: ExerciseFilter()).entries
        XCTAssertEqual(entries.map(\.name), ["Sam Carter", "Andy Rivers"])
        XCTAssertEqual(entries.map(\.miles), [120, 100.25])
    }

    func testAddsUpTheChosenTypes() {
        let filter = ExerciseFilter(run: true, bike: true, swim: true, other: true)
        let entries = Leaderboard([andy, sam], filter: filter).entries
        XCTAssertEqual(entries.map(\.username), ["andy", "sam"])
        XCTAssertEqual(entries.first?.miles, 163.75)
    }

    func testSameMilesAreInOrderOfTheName() {
        let entries = Leaderboard([sam, andy], filter: ExerciseFilter(run: false)).entries
        XCTAssertEqual(entries.map(\.username), ["andy", "sam"])
        XCTAssertEqual(entries.map(\.miles), [0, 0])
    }

    func testMissingValues() {
        let item = LeaderboardItem(JSON: ["username": "nina", "first": "Nina", "last": "Parks"])!
        XCTAssertEqual(Leaderboard([item], filter: ExerciseFilter()).entries.first?.miles, 0)
        XCTAssertEqual(Leaderboard([], filter: ExerciseFilter()).entries, [])
    }
}
