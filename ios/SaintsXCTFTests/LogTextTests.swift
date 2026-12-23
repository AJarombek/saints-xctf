//
//  LogTextTests.swift
//  SaintsXCTFTests
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import XCTest

@testable import SaintsXCTF

/**
 Tests for the texts of a log in the log feed.
 */
class LogTextTests: XCTestCase {

    func testDetails() {
        let log = Log(JSON: [
            "location": "New York, NY", "distance": 5.35, "metric": "miles", "time": "0:36:32", "pace": "0:06:50",
        ])!
        XCTAssertEqual(log.details, ["Location: New York, NY", "5.35 miles", "36:32 (6:50/mi)"])
    }

    func testDetailsWithoutValues() {
        XCTAssertEqual(Log(JSON: ["location": "", "distance": 0, "time": "0:00:00"])!.details, [])
        XCTAssertEqual(Log(JSON: ["time": "1:00:05", "pace": "0:00:00"])!.details, ["1:00:05 (0:00/mi)"])
    }

    func testDate() {
        XCTAssertEqual(Log(JSON: ["date": "2021-05-26"])!.dateText, "May 26, 2021")
        XCTAssertEqual(Log(JSON: ["date": "Wed, 26 May 2021 00:00:00 GMT"])!.dateText, "May 26, 2021")
    }

    func testFormHasTheValuesOfTheLog() {
        let form = ExerciseLog(Log(JSON: ["name": "Run", "date": "2021-05-26", "type": "bike", "feel": 3])!)
        XCTAssertEqual(form.name, "Run")
        XCTAssertEqual(form.exerciseType, .bike)
        XCTAssertEqual(form.feel, 3)
        XCTAssertEqual(
            Calendar.current.dateComponents([.month, .day], from: form.date), DateComponents(month: 5, day: 26))
    }

    func testMentions() {
        let text = Mentions.linked("Ran with @sam and @nina2. 🏃 Thanks @sam!")
        let mentions = text.runs.compactMap { run in run.link.flatMap(Mentions.username) }
        XCTAssertEqual(mentions, ["sam", "nina2", "sam"])
        XCTAssertEqual(String(text.characters), "Ran with @sam and @nina2. 🏃 Thanks @sam!")
        XCTAssertNil(Mentions.username(in: URL(string: "https://saintsxctf.com")!))
    }
}
