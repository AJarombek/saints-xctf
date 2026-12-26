//
//  APIClient.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 3/28/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import Foundation
import ObjectMapper
import os.log

/**
 Class with methods to hit API endpoints.  These API endpoints interact with the database for the application.
 */
class APIClient {

    private static let logTag = OSLog(subsystem: "SaintsXCTF.APIClient.APIClient", category: "APIClient")

    private static var apiBaseUrl: String {
        switch NetworkEnvironment().environment {
        case .localUITestStub:
            return "http://localhost:\(NetworkEnvironment.stubPort)"
        case .local, .localEmail:
            return "http://localhost:5000"
        case .development:
            return "https://dev.api.saintsxctf.com"
        case .production:
            return "https://api.saintsxctf.com"
        }
    }

    // MARK: - GET Requests

    /**
     Handle GET Requests for a User
     - parameters:
         - username: the username of a user to retrieve
         - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func userGetRequest(
        withUsername username: String,
        onError: (() -> Void)? = nil,
        completion: @escaping (User) -> Void
    ) {
        mappedGetRequest(path: "/v2/users/\(username)", key: "user", onError: onError) { json in
            // If no user exists, return an empty user object
            completion(json.flatMap { Mapper<User>().map(JSONString: $0) } ?? User())
        }
    }

    /**
     Handle a GET request for the group memberships of a user
     - parameters:
        - username: Unique identifier for a user of the application
        - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func userGroupsGetRequest(
        withUsername username: String,
        completion: @escaping ([GroupInfo]) -> Void
    ) {
        mappedGetRequest(path: "/v2/users/groups/\(username)", key: "groups") { json in
            if let groups = json.flatMap({ Mapper<GroupInfo>().mapArray(JSONString: $0) }) {
                completion(groups)
            }
        }
    }

    /**
     Handle a GET request for all the teams
     - parameters:
        - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func teamsGetRequest(
        completion: @escaping ([Team]) -> Void
    ) {
        getRequest(path: "/v2/teams") { (response: TeamsResponse) in
            completion(response.teams)
        }
    }

    /**
     Handle a GET request for the groups in a team.  There's no callback for a team without groups.
     - parameters:
        - teamName: Unique identifier for a team
        - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func teamGroupsGetRequest(
        withTeamName teamName: String,
        completion: @escaping ([TeamGroup]) -> Void
    ) {
        getRequest(path: "/v2/teams/groups/\(teamName)") { (response: TeamGroupsResponse) in
            completion(response.team_groups)
        }
    }

    /**
     Handle a GET request for the teams and groups that a user is a member of
     - parameters:
        - username: Unique identifier for a user of the application
        - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func userMembershipsGetRequest(
        withUsername username: String,
        completion: @escaping ([TeamMembership]) -> Void
    ) {
        getRequest(path: "/v2/users/memberships/\(username)") {
            (response: MembershipsResponse) in
            completion(response.memberships)
        }
    }

    /**
     Handle a GET request whose response ObjectMapper parses
     - parameters:
        - path: Path of the API endpoint
        - key: Key of the response's JSON that holds the result.  A response without it gives an empty JSON object.
        - onError: Callback function which is invoked instead of `completion` if the request fails
        - completion:  Callback function which is invoked on the main queue with the JSON under `key`, or with nil if
        the URL or the response can't be parsed
     */
    private static func mappedGetRequest(
        path: String,
        key: String,
        onError: (() -> Void)? = nil,
        completion: @escaping (String?) -> Void
    ) {
        guard let url = URL(string: apiBaseUrl + path) else {
            os_log("Error, Cannot create URL.", log: APIClient.logTag, type: .error)
            OperationQueue.main.addOperation { completion(nil) }
            return
        }

        APIRequest.get(withURL: url, onError: onError) { json in
            var result: String?
            if let jsonDict = try? JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any] {
                let value = jsonDict[key] ?? [String: Any]()
                if JSONSerialization.isValidJSONObject(value),
                    let data = try? JSONSerialization.data(withJSONObject: value)
                {
                    result = String(data: data, encoding: .utf8)
                }
            }

            if result == nil {
                os_log("API Response JSON Parse Failed: %@", log: APIClient.logTag, type: .error, key)
            }
            OperationQueue.main.addOperation { completion(result) }
        }
    }

    /**
     Handle a GET request, and decode the response
     - parameters:
        - path: Path of the API endpoint
        - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    private static func getRequest<Response: Decodable>(
        path: String,
        completion: @escaping (Response) -> Void
    ) {
        guard let url = URL(string: apiBaseUrl + path) else {
            os_log("Error, Cannot create URL.", log: APIClient.logTag, type: .error)
            return
        }

        APIRequest.get(withURL: url) { json in
            if let response = try? JSONDecoder().decode(Response.self, from: Data(json.utf8)) {
                completion(response)
            } else {
                os_log("API Response JSON Parse Failed.", log: APIClient.logTag, type: .error)
            }
        }
    }

    /**
     Handle GET Requests for a Group
     - parameters:
        - groupname: a unique name for a group
        - teamname:  a unique name for the team that a group is in
        - onError: Callback function which is invoked instead of `completion` if the request fails
        - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func groupGetRequest(
        withGroupname groupname: String,
        inTeam teamname: String,
        onError: (() -> Void)? = nil,
        completion: @escaping (Group) -> Void
    ) {
        mappedGetRequest(path: "/v2/groups/\(teamname)/\(groupname)", key: "group", onError: onError) { json in
            if let group = json.flatMap({ Mapper<Group>().map(JSONString: $0) }) {
                completion(group)
            } else {
                onError?()
            }
        }
    }

    /**
     Handle a GET Request for all the members of a group in the database
     - parameters:
        - groupname: a unique name for a group
        - teamname:  a unique name for the team that a group is in
        - onError: Callback function which is invoked instead of `completion` if the request fails
        - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func groupMembersGetRequest(
        withGroupname groupname: String,
        inTeam teamname: String,
        onError: (() -> Void)? = nil,
        completion: @escaping ([GroupMember]?) -> Void
    ) {
        mappedGetRequest(path: "/v2/groups/members/\(teamname)/\(groupname)", key: "group_members", onError: onError) {
            json in
            completion(json.flatMap { Mapper<GroupMember>().mapArray(JSONString: $0) })
        }
    }

    /**
     Handle a GET Request for leaderboard information about a group in the database
     - parameters:
        - groupname: a unique name for a group
        - teamname:  a unique name for the team that a group is in
        - onError: Callback function which is invoked instead of `completion` if the request fails
        - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func groupLeaderboardGetRequest(
        withGroupId groupId: Int,
        inInterval interval: String?,
        onError: (() -> Void)? = nil,
        completion: @escaping ([LeaderboardItem]?) -> Void
    ) {
        let intervalString: String = (interval != nil) ? "/\(interval ?? "")" : ""
        mappedGetRequest(
            path: "/v2/groups/leaderboard/\(groupId)\(intervalString)", key: "leaderboard", onError: onError
        ) {
            json in
            completion(json.flatMap { Mapper<LeaderboardItem>().mapArray(JSONString: $0) })
        }
    }

    /**
     Handle GET Requests for a Log Feed
     - parameters:
         - paramType: the grouping of logs to return (ex. user, group)
         - sortParam: a string to query the param type.  For example, if the paramType is user, the sortParam can
         be the username of a user
         - limit: the maximum number of logs to return
         - offset: not the rapper
         - onError: Callback function which is invoked instead of `completion` if the request fails
         - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func logfeedGetRequest(
        withParamType paramType: String,
        sortParam: String,
        limit: Int,
        offset: Int,
        onError: @escaping () -> Void,
        completion: @escaping ([Log]) -> Void
    ) {
        mappedGetRequest(
            path: "/v2/log_feed/\(paramType)/\(sortParam)/\(limit)/\(offset)", key: "logs", onError: onError
        ) { json in
            if let logfeed = json.flatMap({ Mapper<Log>().mapArray(JSONString: $0) }) {
                completion(logfeed)
            } else {
                onError()
            }
        }
    }

    /**
     Handle GET Requests for a Range View
     - parameters:
         - paramType: the grouping of range views to return (ex. user, group)
         - sortParam: a string to query the param type.  For example, if the paramType is user, the sortParam can
         be the username of a user
         - filter: the types of exercises to include in the range view (any combination of 'r', 'b', 's', 'o') where
         r->Run, b->Bike, s->Swim, o->Other
         - start: the first day in the range view
         - end: the last day in the range view
         - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func rangeViewGetRequest(
        withParamType paramType: String,
        sortParam: String,
        filter: String,
        start: String,
        end: String,
        completion: @escaping ([RangeView]) -> Void
    ) {
        mappedGetRequest(path: "/v2/range_view/\(paramType)/\(sortParam)/\(filter)/\(start)/\(end)", key: "range_view")
        {
            json in
            completion(json.flatMap { Mapper<RangeView>().mapArray(JSONString: $0) } ?? [])
        }
    }

    // MARK: - POST Requests

    /**
     Handle POST Requests for a User
     - parameters:
         - user: an object representing the user to create on the server
         - onError: Callback function which is invoked with the API's error message, if there is one
         - completion:  Callback function which is invoked once the POST request is fulfilled
     */
    public static func userPostRequest(
        withUser user: User,
        onError: @escaping (String?) -> Void,
        completion: @escaping (User?) -> Void
    ) {

        let usersPostEndpoint = "\(apiBaseUrl)/v2/users/"
        guard let url = URL(string: usersPostEndpoint) else {
            os_log("Error, Cannot create URL.", log: APIClient.logTag, type: .error)
            return
        }

        // Convert the User to a JSON string
        let userJSON = Mapper().toJSONString(user, prettyPrint: false)

        APIRequest.post(
            withURL: url,
            andJson: userJSON ?? "",
            authRequired: false,
            onError: onError
        ) {
            (json) -> Void in

            let body = try? JSONSerialization.jsonObject(with: Data((json ?? "").utf8)) as? [String: Any]
            completion(Mapper<User>().map(JSONObject: body?["user"]))
        }
    }

    /**
     Handle POST Requests for a Log
     - parameters:
         - log: an object representing the exercie log to create on the server
         - completion:  Callback function which is invoked once the POST request is fulfilled
     */
    public static func logPostRequest(
        withLog log: Log,
        completion: @escaping (Log?) -> Void
    ) {

        let logPostEndpoint = "\(apiBaseUrl)/v2/logs/"
        guard let url = URL(string: logPostEndpoint) else {
            os_log("Error, Cannot create URL.", log: APIClient.logTag, type: .error)
            return
        }

        // Convert the Log to a JSON string
        let logJSON = Mapper().toJSONString(log, prettyPrint: false)

        APIRequest.post(withURL: url, andJson: logJSON ?? "") {
            (json) -> Void in

            let jsonResponse = json ?? ""

            do {
                if let jsonDict = try JSONSerialization.jsonObject(with: Data(jsonResponse.utf8), options: [])
                    as? [String: Any]
                {
                    let logJsonDict = jsonDict["log"] ?? [:]

                    let logJson = try JSONSerialization.data(withJSONObject: logJsonDict, options: [])
                    let logJsonString = String(data: logJson, encoding: String.Encoding.utf8) ?? "{}"

                    if let log: Log = Mapper<Log>().map(JSONString: logJsonString) {
                        os_log("%@", log: APIClient.logTag, type: .debug, log.toJSONString()!)

                        OperationQueue.main.addOperation {
                            completion(log)
                        }
                    } else {
                        os_log("Log Conversion Failed.", log: APIClient.logTag, type: .error)

                        OperationQueue.main.addOperation {
                            completion(nil)
                        }
                    }
                }
            } catch {
                os_log("API Response JSON Parse Failed.", log: APIClient.logTag, type: .error)

                OperationQueue.main.addOperation {
                    completion(nil)
                }
            }
        }
    }

    /**
     Handle POST Requests for a Comment
     - parameters:
         - comment: an object representing the comment to create on the server
         - completion:  Callback function which is invoked once the POST request is fulfilled
     */
    public static func commentPostRequest(
        withComment comment: Comment,
        completion: @escaping (Comment?) -> Void
    ) {

        let commentPostEndpoint = "\(apiBaseUrl)/v2/comments/"
        guard let url = URL(string: commentPostEndpoint) else {
            os_log("Error, Cannot create URL.", log: APIClient.logTag, type: .error)
            return
        }

        // Convert the Comment to a JSON string
        let commentJSON = Mapper().toJSONString(comment, prettyPrint: false)

        APIRequest.post(withURL: url, andJson: commentJSON ?? "") {
            (json) -> Void in

            let jsonResponse = json ?? ""

            do {
                if let jsonDict = try JSONSerialization.jsonObject(with: Data(jsonResponse.utf8), options: [])
                    as? [String: Any]
                {
                    let commentJsonDict = jsonDict["comment"] ?? [:]

                    let commentJson = try JSONSerialization.data(withJSONObject: commentJsonDict, options: [])
                    let commentJsonString = String(data: commentJson, encoding: String.Encoding.utf8) ?? "{}"

                    if let comment: Comment = Mapper<Comment>().map(JSONString: commentJsonString) {
                        os_log("%@", log: APIClient.logTag, type: .debug, comment.toJSONString()!)

                        OperationQueue.main.addOperation {
                            completion(comment)
                        }
                    } else {
                        os_log("Comment Conversion Failed.", log: APIClient.logTag, type: .error)

                        OperationQueue.main.addOperation {
                            completion(nil)
                        }
                    }
                }
            } catch {
                os_log("API Response JSON Parse Failed.", log: APIClient.logTag, type: .error)

                OperationQueue.main.addOperation {
                    completion(nil)
                }
            }
        }
    }

    // MARK: - PUT Requests

    /**
     Handle PUT Requests for a User
     - parameters:
         - username: the username of an existing user on the server
         - user: an object representing the updated user to reflect on the server
         - completion:  Callback function which is invoked once the PUT request is fulfilled
     */
    public static func userPutRequest(
        withUsername username: String,
        andUser user: User,
        completion: @escaping (User?) -> Void
    ) {

        let usersPutEndpoint = "\(apiBaseUrl)/v2/users/\(username)"
        guard let url = URL(string: usersPutEndpoint) else {
            os_log("Error, Cannot create URL.", log: APIClient.logTag, type: .error)
            return
        }

        // Convert the User to a JSON string
        let userJSON = Mapper().toJSONString(user, prettyPrint: false)

        APIRequest.put(withURL: url, andJson: userJSON ?? "") {
            (json: String?) -> Void in

            let jsonResponse = json ?? ""

            do {
                if let jsonDict = try JSONSerialization.jsonObject(with: Data(jsonResponse.utf8), options: [])
                    as? [String: Any]
                {
                    let userJsonDict = jsonDict["user"] ?? [:]

                    let userJson = try JSONSerialization.data(withJSONObject: userJsonDict, options: [])
                    let userJsonString = String(data: userJson, encoding: String.Encoding.utf8) ?? "{}"

                    if let user: User = Mapper<User>().map(JSONString: userJsonString) {
                        os_log("%@", log: APIClient.logTag, type: .debug, user.description)

                        OperationQueue.main.addOperation {
                            completion(user)
                        }
                    } else {
                        os_log("User Conversion Failed.", log: APIClient.logTag, type: .error)

                        // If no user exists, return an empty user object
                        OperationQueue.main.addOperation {
                            completion(nil)
                        }
                    }
                }
            } catch {
                os_log("API Response JSON Parse Failed.", log: APIClient.logTag, type: .error)
                OperationQueue.main.addOperation {
                    completion(nil)
                }
            }
        }
    }

    /**
     Handle PUT Requests for the teams and groups that a user is a member of
     - parameters:
         - username: the username of an existing user on the server
         - changes: the teams and groups that the user joins and leaves
         - completion:  Callback function which is invoked with whether the changes are saved
     */
    public static func userMembershipsPutRequest(
        withUsername username: String,
        andChanges changes: MembershipChanges,
        completion: @escaping (Bool) -> Void
    ) {
        guard let url = URL(string: "\(apiBaseUrl)/v2/users/memberships/\(username)"),
            let body = try? JSONEncoder().encode(changes)
        else {
            os_log("Error, Cannot create the request.", log: APIClient.logTag, type: .error)
            completion(false)
            return
        }

        APIRequest.put(withURL: url, andJson: String(decoding: body, as: UTF8.self)) {
            json in
            completion(json != nil)
        }
    }

    /**
     Handle PUT Requests for a Log
     - parameters:
         - logID: the unique logId of an existing log on the server
         - log: an object representing the updated log to reflect on the server
         - completion:  Callback function which is invoked once the PUT request is fulfilled
     */
    public static func logPutRequest(
        withLogID logID: Int,
        andLog log: Log,
        completion: @escaping (Log?) -> Void
    ) {

        let logPutEndpoint = "\(apiBaseUrl)/v2/logs/\(logID)"
        guard let url = URL(string: logPutEndpoint) else {
            os_log("Error, Cannot create URL.", log: APIClient.logTag, type: .error)
            return
        }

        // Convert the User to a JSON string
        let logJSON = Mapper().toJSONString(log, prettyPrint: false)

        APIRequest.put(withURL: url, andJson: logJSON ?? "") {
            (json) -> Void in

            let jsonResponse = json ?? ""

            do {
                if let jsonDict = try JSONSerialization.jsonObject(with: Data(jsonResponse.utf8), options: [])
                    as? [String: Any]
                {
                    let logJsonDict = jsonDict["log"] ?? [:]

                    let logJson = try JSONSerialization.data(withJSONObject: logJsonDict, options: [])
                    let logJsonString = String(data: logJson, encoding: String.Encoding.utf8) ?? "{}"

                    if let log: Log = Mapper<Log>().map(JSONString: logJsonString) {
                        os_log("%@", log: APIClient.logTag, type: .debug, log.toJSONString()!)

                        OperationQueue.main.addOperation {
                            completion(log)
                        }
                    } else {
                        os_log("Log Conversion Failed.", log: APIClient.logTag, type: .error)

                        OperationQueue.main.addOperation {
                            completion(nil)
                        }
                    }
                }
            } catch {
                os_log("API Response JSON Parse Failed.", log: APIClient.logTag, type: .error)

                OperationQueue.main.addOperation {
                    completion(nil)
                }
            }
        }
    }

    // MARK: - DELETE Requests

    /**
     Handle DELETE Requests for a Log
     - parameters:
         - logID: the unique log identifier of an existing log on the server
         - completion:  Callback function which is invoked once the DELETE request is fulfilled
     */
    public static func logDeleteRequest(
        withLogID logID: Int,
        completion: @escaping (Bool) -> Void
    ) {

        let logDeleteEndpoint = "\(apiBaseUrl)/v2/logs/soft/\(logID)"
        guard let url = URL(string: logDeleteEndpoint) else {
            os_log("Error, Cannot create URL.", log: APIClient.logTag, type: .error)
            return
        }

        APIRequest.delete(withURL: url) {
            (success) -> Void in

            os_log("Delete Result: %@", log: APIClient.logTag, type: .debug, String(success))

            OperationQueue.main.addOperation {
                completion(success)
            }
        }
    }

}
