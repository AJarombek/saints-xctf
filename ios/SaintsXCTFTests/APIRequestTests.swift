//
//  APIRequestTests.swift
//  SaintsXCTFTests
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import XCTest

@testable import SaintsXCTF

/**
 Tests for the requests to the API, and for when each of them calls back.
 */
class APIRequestTests: XCTestCase {

    private let url = URL(string: "https://api.example.com/v2/logs/1")!
    private let oldSession = APIRequest.session

    override func setUp() {
        UserJWT.jwt = "a.b.c"
    }

    override func tearDown() {
        APIRequest.session = oldSession
        _ = UserJWT.removeJWT()
        _ = SignedInUser.removeUser()
    }

    func testRequests() {
        FakeAPI.answer = (200, Data("{}".utf8))

        for method in ["GET", "POST", "PUT", "DELETE"] {
            XCTAssertEqual(callbacks(of: method).count, 1)

            let request = FakeAPI.request
            let hasBody = ["POST", "PUT"].contains(method)
            XCTAssertEqual(request?.httpMethod, method)
            XCTAssertEqual(request?.url, url)
            XCTAssertEqual(request?.value(forHTTPHeaderField: "Accept"), "application/json")
            XCTAssertEqual(request?.value(forHTTPHeaderField: "Authorization"), "Bearer a.b.c")
            XCTAssertEqual(request?.value(forHTTPHeaderField: "Content-Type"), hasBody ? "application/json" : nil)
            XCTAssertEqual(FakeAPI.body, hasBody ? "{\"miles\":5}" : "")
        }
    }

    func testRequestsWithoutAuthorization() {
        FakeAPI.answer = (200, Data("{}".utf8))

        for method in ["GET", "POST", "PUT", "DELETE"] {
            XCTAssertEqual(callbacks(of: method, authRequired: false).count, 1)
            XCTAssertNil(FakeAPI.request?.value(forHTTPHeaderField: "Authorization"), method)
        }
    }

    func testSuccess() {
        FakeAPI.answer = (201, Data("{\"log\":\"é\"}".utf8))
        XCTAssertEqual(callbacks(of: "GET"), ["completion {\"log\":\"é\"}"])
        XCTAssertEqual(callbacks(of: "POST"), ["completion {\"log\":\"é\"}"])
        XCTAssertEqual(callbacks(of: "PUT"), ["completion {\"log\":\"é\"}"])
        XCTAssertEqual(callbacks(of: "DELETE"), ["completion true"])
    }

    func testSuccessWithoutABody() {
        FakeAPI.answer = (204, Data())
        XCTAssertEqual(callbacks(of: "GET"), ["completion "])
        XCTAssertEqual(callbacks(of: "POST"), ["completion "])
        XCTAssertEqual(callbacks(of: "PUT"), ["completion "])
        XCTAssertEqual(callbacks(of: "DELETE"), ["completion true"])
    }

    func testNoConnection() {
        FakeAPI.answer = nil
        XCTAssertEqual(callbacks(of: "GET"), ["onError"])
        XCTAssertEqual(callbacks(of: "POST"), ["completion nil"])
        XCTAssertEqual(callbacks(of: "PUT"), ["completion nil"])
        XCTAssertEqual(callbacks(of: "DELETE"), ["completion false"])
        XCTAssertEqual(UserJWT.jwt, "a.b.c")
    }

    func testRefusedRequest() {
        FakeAPI.answer = (400, Data("{\"error\":\"No such log\"}".utf8))
        XCTAssertEqual(callbacks(of: "GET"), ["onError"])
        XCTAssertEqual(callbacks(of: "POST"), ["onError No such log", "completion nil"])
        XCTAssertEqual(callbacks(of: "PUT"), ["completion nil"])
        XCTAssertEqual(callbacks(of: "DELETE"), ["completion false"])
        XCTAssertEqual(UserJWT.jwt, "a.b.c")
    }

    func testRefusedRequestWithoutAMessage() {
        for body in ["<html>Bad Gateway</html>", "[]", "{\"error\":null}", ""] {
            FakeAPI.answer = (502, Data(body.utf8))
            XCTAssertEqual(callbacks(of: "POST"), ["onError nil", "completion nil"], body)
        }
    }

    func testInvalidTokenSignsOut() {
        for status in [401, 403] {
            for method in ["GET", "POST", "PUT", "DELETE"] {
                UserJWT.jwt = "a.b.c"
                FakeAPI.answer = (status, Data("{}".utf8))
                XCTAssertFalse(callbacks(of: method).isEmpty)
                XCTAssertEqual(UserJWT.jwt, "", "\(method) \(status)")
            }
        }
    }

    func testSuccessThatIsNotText() {
        FakeAPI.answer = (200, Data([0xFF, 0xFE, 0xFF]))
        XCTAssertEqual(callbacks(of: "GET"), [])
        XCTAssertEqual(callbacks(of: "POST"), [])
        XCTAssertEqual(callbacks(of: "PUT"), [])
        XCTAssertEqual(callbacks(of: "DELETE"), ["completion true"])
    }

    /**
     Send a request, and wait until it's answered.
     - parameters:
     - method: the HTTP method of the request
     - authRequired: whether the request has the user's token
     - returns: the callbacks that were called on the main thread, in order, with their arguments
     */
    private func callbacks(of method: String, authRequired: Bool = true) -> [String] {
        let answered = expectation(description: "\(method) is answered")
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [FakeAPI.self]
        APIRequest.session = URLSession(
            configuration: configuration,
            delegate: SessionEnd { answered.fulfill() },
            delegateQueue: nil
        )

        var called: [String] = []

        func call(_ callback: String) {
            XCTAssertTrue(Thread.isMainThread)
            called.append(callback)
        }

        switch method {
        case "GET":
            APIRequest.get(withURL: url, authRequired: authRequired, onError: { call("onError") }) {
                call("completion \($0)")
            }
        case "POST":
            APIRequest.post(
                withURL: url,
                andJson: "{\"miles\":5}",
                authRequired: authRequired,
                onError: { call("onError \($0 ?? "nil")") }
            ) { call("completion \($0 ?? "nil")") }
        case "PUT":
            APIRequest.put(withURL: url, andJson: "{\"miles\":5}", authRequired: authRequired) {
                call("completion \($0 ?? "nil")")
            }
        default:
            APIRequest.delete(withURL: url, authRequired: authRequired) { call("completion \($0)") }
        }

        APIRequest.session.finishTasksAndInvalidate()
        wait(for: [answered], timeout: 10)
        return called
    }
}

/**
 Calls back on the main thread when a session has ended, after everything that its requests left for the main thread.
 */
private class SessionEnd: NSObject, URLSessionDelegate {

    private let onEnd: () -> Void

    init(onEnd: @escaping () -> Void) {
        self.onEnd = onEnd
    }

    func urlSession(_ session: URLSession, didBecomeInvalidWithError error: Error?) {
        OperationQueue.main.addOperation(onEnd)
    }
}

/**
 Answers every request of a session without a connection.
 */
private class FakeAPI: URLProtocol {

    // The status code and body of the answer.  Without an answer there's no connection.
    static var answer: (status: Int, body: Data)?

    // The last request and its body
    static var request: URLRequest?
    static var body = ""

    override class func canInit(with request: URLRequest) -> Bool { true }

    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        FakeAPI.request = request
        FakeAPI.body = request.httpBodyStream.map(FakeAPI.read) ?? ""

        guard let answer = FakeAPI.answer else {
            client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
            return
        }

        let response = HTTPURLResponse(
            url: request.url!, statusCode: answer.status, httpVersion: nil, headerFields: nil)!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: answer.body)
        client?.urlProtocolDidFinishLoading(self)
    }

    override func stopLoading() {}

    private static func read(_ stream: InputStream) -> String {
        stream.open()
        defer { stream.close() }

        var buffer = [UInt8](repeating: 0, count: 1024)
        let count = stream.read(&buffer, maxLength: buffer.count)
        return String(decoding: buffer.prefix(max(count, 0)), as: UTF8.self)
    }
}
