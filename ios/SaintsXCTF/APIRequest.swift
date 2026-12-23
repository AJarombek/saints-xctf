//
//  APIResponse.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 3/28/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import Foundation
import ObjectMapper
import os.log

/**
 Class with helper methods to make HTTP API requests
 */
class APIRequest {

    private enum RequestError: Error {
        // There is no response, for example without a connection
        case noResponse
        // The status code of the response is an error.  It has the body of the response.
        case refused(Data)
    }

    private static let logTag = OSLog(subsystem: "SaintsXCTF.APIClient.APIRequest", category: "APIRequest")

    // Unit tests replace the session with one that has a fake API
    static var session = URLSession(configuration: .default)

    /**
     Handle HTTP GET Requests to the API.  Fetching data is an asynchronous process, so the
     @escaping annotation lets the compiler know that the closure might not get called immediately
     - parameters:
     - url: the HTTP API URL to invoke
     - onError: Callback function which is invoked instead of `completion` if the request fails
     - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func get(
        withURL url: URL,
        authRequired: Bool = true,
        authToken: String = "Bearer \(UserJWT.jwt)",
        onError: (() -> Void)? = nil,
        completion: @escaping (String) -> Void
    ) {
        send("GET", url, authToken: authRequired ? authToken : nil) { result in
            switch result {
            case .success(let data):
                if let json = text(data) {
                    completion(json)
                }
            case .failure:
                onError?()
            }
        }
    }

    /**
     Handle HTTP POST Requests to the API
     - parameters:
     - url: the HTTP API URL to invoke
     - json: JSON to use as the HTTP request body
     - onError: Callback function which is invoked with the API's error message, before `completion`
     - completion:  Callback function which is invoked once the POST request is fulfilled
     */
    public static func post(
        withURL url: URL,
        andJson json: String,
        authRequired: Bool = true,
        authToken: String = "Bearer \(UserJWT.jwt)",
        onError: ((String?) -> Void)? = nil,
        completion: @escaping (String?) -> Void
    ) {
        send("POST", url, json: json, authToken: authRequired ? authToken : nil) { result in
            switch result {
            case .success(let data):
                if let json = text(data) {
                    completion(json)
                }
            case .failure(.noResponse):
                completion(nil)
            case .failure(.refused(let data)):
                let errorBody = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
                onError?(errorBody?["error"] as? String)
                completion(nil)
            }
        }
    }

    /**
     Handle HTTP PUT Requests to the API
     - parameters:
     - url: the HTTP API URL to invoke
     - json: JSON to use as the HTTP request body
     - completion:  Callback function which is invoked once the PUT request is fulfilled
     */
    public static func put(
        withURL url: URL,
        andJson json: String,
        authRequired: Bool = true,
        authToken: String = "Bearer \(UserJWT.jwt)",
        completion: @escaping (String?) -> Void
    ) {
        send("PUT", url, json: json, authToken: authRequired ? authToken : nil) { result in
            switch result {
            case .success(let data):
                if let json = text(data) {
                    completion(json)
                }
            case .failure:
                completion(nil)
            }
        }
    }

    /**
     Handle HTTP DELETE Requests to the API
     - parameters:
     - url: the HTTP API URL to invoke
     - completion:  Callback function which is invoked once the DELETE request is fulfilled
     */
    public static func delete(
        withURL url: URL,
        authRequired: Bool = true,
        authToken: String = "Bearer \(UserJWT.jwt)",
        completion: @escaping (Bool) -> Void
    ) {
        send("DELETE", url, authToken: authRequired ? authToken : nil) { result in
            switch result {
            case .success:
                completion(true)
            case .failure:
                completion(false)
            }
        }
    }

    /**
     Send an HTTP request to the API
     - parameters:
     - method: the HTTP method
     - url: the HTTP API URL to invoke
     - json: JSON to use as the HTTP request body
     - authToken: the value of the Authorization header, or `nil` to send the request without it
     - completion: Callback function which is invoked on the main thread with the body of the response
     */
    private static func send(
        _ method: String,
        _ url: URL,
        json: String? = nil,
        authToken: String?,
        completion: @escaping (Result<Data, RequestError>) -> Void
    ) {
        os_log("%{public}@ request url %@", log: APIRequest.logTag, type: .debug, method, url.path)

        var urlRequest = URLRequest(url: url)
        urlRequest.httpMethod = method
        urlRequest.addValue("application/json", forHTTPHeaderField: "Accept")

        if let json {
            urlRequest.httpBody = Data(json.utf8)
            urlRequest.addValue("application/json", forHTTPHeaderField: "Content-Type")
        }

        if let authToken {
            urlRequest.addValue(authToken, forHTTPHeaderField: "Authorization")
        }

        let task = session.dataTask(with: urlRequest) { (data, response, error) in
            let result: Result<Data, RequestError>

            if let httpResponse = response as? HTTPURLResponse, let data, error == nil {
                if 200..<300 ~= httpResponse.statusCode {
                    result = .success(data)
                } else {
                    handleErrorCode(httpResponse: httpResponse)
                    result = .failure(.refused(data))
                }
            } else {
                os_log("Error with %{public}@ request.", log: APIRequest.logTag, type: .error, method)
                os_log("%{public}@", log: APIRequest.logTag, type: .error, String(describing: error))
                result = .failure(.noResponse)
            }

            OperationQueue.main.addOperation {
                completion(result)
            }
        }
        task.resume()
    }

    /**
     Read the body of a response as text
     - parameters:
     - data: the body of the response
     - returns: the text, or `nil` if the body isn't text
     */
    private static func text(_ data: Data) -> String? {
        let text = String(data: data, encoding: .utf8)

        if text == nil {
            os_log("Error, the response is not text.", log: APIRequest.logTag, type: .error)
        }

        return text
    }

    private static func handleErrorCode(httpResponse: HTTPURLResponse) {
        os_log(
            "Request returned unexpected error code %@",
            log: APIRequest.logTag,
            type: .error,
            "\(httpResponse.statusCode)"
        )

        // The API returns 403 for an invalid token, and is going to return 401 instead
        if [401, 403].contains(httpResponse.statusCode) {
            DispatchQueue.main.async {
                // Without a user, the app shows the sign in page
                _ = UserJWT.removeJWT()
                _ = SignedInUser.removeUser()
            }
        }
    }
}
