//
//  SaintsXCTFTests.swift
//  SaintsXCTFTests
//
//  Created by Andy Jarombek on 1/29/19.
//  Copyright © 2019 Andy Jarombek. All rights reserved.
//

import XCTest
import ObjectMapper
@testable import SaintsXCTF

/**
 Unit tests for the session of the signed in user
 */
class SaintsXCTFTests: XCTestCase {

    override func setUp() {
        _ = UserJWT.removeJWT()
        _ = SignedInUser.removeUser()
    }

    override func tearDown() {
        _ = UserJWT.removeJWT()
        _ = SignedInUser.removeUser()
    }

    func testJWTIsSavedAndRemoved() {
        UserJWT.jwt = "a.b.c"
        XCTAssertTrue(UserJWT.saveJWT())

        UserJWT.jwt = ""
        _ = UserJWT()
        XCTAssertEqual(UserJWT.jwt, "a.b.c")

        XCTAssertTrue(UserJWT.removeJWT())
        _ = UserJWT()
        XCTAssertEqual(UserJWT.jwt, "")
    }

    func testJWTOfAnOldVersionMovesToTheKeychain() throws {
        let archive = try NSKeyedArchiver.archivedData(withRootObject: "old.jwt.value", requiringSecureCoding: false)
        try archive.write(to: UserJWT.oldArchiveURL)

        _ = UserJWT()
        XCTAssertEqual(UserJWT.jwt, "old.jwt.value")
        XCTAssertFalse(FileManager.default.fileExists(atPath: UserJWT.oldArchiveURL.path))

        UserJWT.jwt = ""
        _ = UserJWT()
        XCTAssertEqual(UserJWT.jwt, "old.jwt.value")
    }

    func testSignedInUserIsSavedWithoutPassword() throws {
        let json = """
            {
                "username": "andy", "first": "Andy", "last": "Rivers", "password": "secret", "salt": "salt",
                "week_start": "monday", "flair": ["Site Creator"], "statistics": {"miles": 5.5},
                "groups": [{"id": 1, "group_name": "alumni", "group_title": "Alumni", "status": "accepted"}],
                "notifications": [{"notification_id": "1", "username": "andy", "description": "Hello"}]
            }
            """
        let user = try XCTUnwrap(Mapper<User>().map(JSONString: json))
        user.member_since = Date(timeIntervalSince1970: 0)
        SignedInUser.user = user
        XCTAssertTrue(SignedInUser.saveUser())

        SignedInUser.user = User()
        SignedInUser.restore()

        let saved = SignedInUser.user
        XCTAssertEqual(saved.username, "andy")
        XCTAssertEqual(saved.first, "Andy")
        XCTAssertEqual(saved.week_start, "monday")
        XCTAssertEqual(saved.flair, ["Site Creator"])
        XCTAssertEqual(saved.statistics, ["miles": 5.5])
        XCTAssertEqual(saved.member_since, Date(timeIntervalSince1970: 0))
        XCTAssertEqual(saved.groups?.first?.id, 1)
        XCTAssertEqual(saved.groups?.first?.group_name, "alumni")
        XCTAssertEqual(saved.notifications?.first?.notification_description, "Hello")
        XCTAssertNil(saved.password)
        XCTAssertNil(saved.salt)
    }

    func testRemovedUserIsNotRestored() {
        SignedInUser.user.username = "andy"
        XCTAssertTrue(SignedInUser.saveUser())
        XCTAssertTrue(SignedInUser.removeUser())
        SignedInUser.restore()
        XCTAssertEqual(SignedInUser.user.username, "")
    }
}
