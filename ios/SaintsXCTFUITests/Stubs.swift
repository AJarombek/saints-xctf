//
//  Stubs.swift
//  SaintsXCTFUITests
//
//  Created by Andrew Jarombek on 5/25/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import Foundation
import Swifter

enum StubHttpVerb: String, CaseIterable, Identifiable {
    case get
    case post
    case put
    case delete

    var id: String {
        self.rawValue
    }
}

enum StubHttpStatus: String, CaseIterable, Identifiable {
    case ok
    case badRequest

    var id: String {
        self.rawValue
    }
}

class Stubs {
    /**
     The port of the API.  The other servers use the next two ports.  Tests that run at the same time on several
     simulators need different ports, which are set with the environment variable 'TEST_RUNNER_STUB_PORT' of xcodebuild.
     */
    static let port = UInt16(ProcessInfo.processInfo.environment["STUB_PORT"] ?? "") ?? 9080

    /**
     Arguments that make the app use the stubs
     */
    static let launchArguments = ["UI_STUB_TESTING", "-STUB_PORT", String(port)]

    let server = HttpServer()
    let authServer = HttpServer()
    let fnServer = HttpServer()

    /**
     Start the stubs of the API and the auth service.  The user 'andy' is able to sign in.
     */
    func start() throws {
        // By default the servers have a background priority, and then requests time out when the computer is busy
        try server.start(Stubs.port, priority: .userInitiated)
        try authServer.start(Stubs.port + 1, priority: .userInitiated)
        try fnServer.start(Stubs.port + 2, priority: .userInitiated)

        authServer.post["/token"] = { _ in .ok(.json(["result": "header.payload.signature"] as AnyObject)) }
        stubRequest(path: "/v2/users/andy", jsonData: UserStubs().andyData)
    }

    func stop() {
        server.stop()
        authServer.stop()
        fnServer.stop()
    }

    /**
     Stub the range view of a user for any dates.  There is one activity, on the first day that's asked for.
     */
    func stubRangeView(username: String, miles: Double) {
        server.get["/v2/range_view/user/\(username)/r/:start/:end"] = { request in
            let formatter = DateFormatter()
            formatter.locale = Locale(identifier: "en_US_POSIX")
            formatter.timeZone = TimeZone(secondsFromGMT: 0)
            formatter.dateFormat = "yyyy-MM-dd"

            guard let start = formatter.date(from: request.params[":start"] ?? "") else {
                return .badRequest(nil)
            }

            formatter.dateFormat = "E, dd MMM yyyy HH:mm:ss 'GMT'"
            let activity: [String: Any] = ["date": formatter.string(from: start), "feel": 7, "miles": miles]
            return .ok(.json(["range_view": [activity]] as AnyObject))
        }
    }

    func stubRequest(path: String, jsonData: Data, verb: StubHttpVerb = .get, status: StubHttpStatus = .ok) {
        guard let json = try? JSONSerialization.jsonObject(with: jsonData, options: .mutableContainers) else {
            return
        }

        let response: ((HttpRequest) -> HttpResponse) = { _ in
            if status == .badRequest {
                return HttpResponse.badRequest(.json(json as AnyObject))
            } else {
                return HttpResponse.ok(.json(json as AnyObject))
            }
        }

        if verb == .post {
            server.post[path] = response
        } else if verb == .put {
            server.put[path] = response
        } else if verb == .delete {
            server.delete[path] = response
        } else {
            server.get[path] = response
        }
    }
}
