//
//  LogFeedStubs.swift
//  SaintsXCTFUITests
//
//  Created by Andrew Jarombek on 5/25/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import Foundation

struct LogFeedStubs {
    let pageOne = """
            {
                "logs": [
                    {
                        "comments": [],
                        "date": "2021-05-26",
                        "description": "Running is hard, even with @sam.  Taking it one mile at a time.",
                        "distance": 5.35,
                        "feel": 5,
                        "first": "Andrew",
                        "last": "Rivers",
                        "location": "New York, NY",
                        "log_id": 2,
                        "metric": "miles",
                        "miles": 5.35,
                        "name": "Central Park Trails",
                        "pace": "0:06:50",
                        "time": "0:36:32",
                        "type": "run",
                        "username": "andy"
                    },
                    {
                        "comments": [{
              "comment_id": 1,
              "content": "Welcome back @sam",
              "first": "Nina",
              "last": "Parks",
              "log_id": 1,
              "time": "Tue, 25 May 2021 20:00:00 GMT",
              "username": "nina"
            }],
                        "date": "2021-05-25",
                        "description": "Had to take three weeks off, but happy to be running again with @nobody.",
                        "distance": 5.37,
                        "feel": 6,
                        "first": "Sam",
                        "last": "Carter",
                        "location": "New York, NY",
                        "log_id": 1,
                        "metric": "miles",
                        "miles": 5.37,
                        "name": "Central Park Trails",
                        "pace": "0:06:54",
                        "time": "0:37:03",
                        "type": "run",
                        "username": "sam"
                    }
                ],
                "next": "/v2/log_feed/all/all/25/25",
                "pages": 2,
                "prev": null,
                "self": "/v2/log_feed/all/all/25/25"
            }
        """

    var pageOneData: Data {
        get {
            return pageOne.data(using: .utf8)!
        }
    }

    /**
     Get a page of logs with decreasing ids
     - parameters:
     - id: The id of the newest log on the page
     - count: How many logs are on the page
     */
    func page(from id: Int, count: Int) -> Data {
        let logs = (0..<count).map { index in
            [
                "comments": [], "date": "2021-05-26", "distance": 5.35, "feel": 5, "first": "Sam", "last": "Carter",
                "log_id": id - index, "metric": "miles", "name": "Morning Run", "type": "run", "username": "sam",
            ] as [String: Any]
        }
        return (try? JSONSerialization.data(withJSONObject: ["logs": logs])) ?? Data()
    }
}
