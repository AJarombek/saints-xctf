//
//  FnClient.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 4/19/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import Foundation
import ObjectMapper
import os.log

class FnClient {

    private static let logTag = OSLog(subsystem: "SaintsXCTF.APIClient.FnClient", category: "FnClient")

    private static var fnBaseUrl: String {
        switch NetworkEnvironment().environment {
        case .localUITestStub:
            return "http://localhost:\(NetworkEnvironment.stubPort + 2)"
        case .local:
            return "http://localhost:5002"
        case .localEmail, .development:
            return "https://dev.fn.saintsxctf.com"
        case .production:
            return "https://fn.saintsxctf.com"
        }
    }

    // MARK: - POST Requests

    /**
     Handle POST Requests to send a user's report/feedback to my email.
     - parameters:
         - firstName: First name of the user making the report.
         - lastName: Last name of the user making the report.
         - report: Text body of the report.
         - completion: Callback function which is invoked once the POST request is fulfilled.
     */
    public static func emailReportPostRequest(
        firstName: String,
        lastName: String,
        report: String,
        completion: @escaping (FnResult?) -> Void
    ) {
        let emailReportEndpoint = "\(fnBaseUrl)/email/report"
        guard let url = URL(string: emailReportEndpoint) else {
            os_log("Error, Cannot create URL.", log: FnClient.logTag, type: .error)
            return
        }

        var requestBody: String?

        do {
            let requestBodyDictionary: [String: String] = [
                "firstName": firstName, "lastName": lastName, "report": report,
            ]
            let requestBodyJSON = try JSONSerialization.data(withJSONObject: requestBodyDictionary, options: [])
            requestBody = String(data: requestBodyJSON, encoding: String.Encoding.utf8)
        } catch {
            os_log("Error, Failed to Create Request Body JSON.", log: FnClient.logTag, type: .error)
            return
        }

        APIRequest.post(
            withURL: url, andJson: requestBody ?? "", fromController: nil, authRequired: true, authToken: UserJWT.jwt
        ) {
            (json) -> Void in

            if let result: FnResult = Mapper<FnResult>().map(JSONString: json ?? "") {
                os_log("%@", log: FnClient.logTag, type: .debug, result.toJSONString()!)

                OperationQueue.main.addOperation {
                    completion(result)
                }
            } else {
                os_log("Email Result Conversion Failed.", log: FnClient.logTag, type: .error)

                OperationQueue.main.addOperation {
                    completion(nil)
                }
            }
        }
    }

    /**
     Handle POST Requests to get a URL that a profile picture can be uploaded to
     - parameters:
     - username: Username of the signed in user.
     - contentType: MIME type of the picture.
     - completion: Callback function which is invoked once the POST request is fulfilled.
     */
    static func pictureUploadPostRequest(
        withUsername username: String, contentType: String, completion: @escaping (PictureUpload?) -> Void
    ) {
        guard let url = URL(string: "\(fnBaseUrl)/uasset/signed-url/user"),
            let body = try? JSONEncoder().encode(["username": username, "contentType": contentType])
        else {
            completion(nil)
            return
        }

        APIRequest.post(
            withURL: url, andJson: String(decoding: body, as: UTF8.self), fromController: nil, authToken: UserJWT.jwt
        ) { json in
            completion(json.flatMap { try? JSONDecoder().decode(PictureUpload.self, from: Data($0.utf8)) })
        }
    }
}

/**
 Where a picture can be uploaded, and the name that it gets in the bucket.
 */
struct PictureUpload: Decodable {
    let uploadUrl: String
    let key: String
}
