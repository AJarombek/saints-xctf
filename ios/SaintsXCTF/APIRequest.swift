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
    
    private static let logTag = OSLog(subsystem: "SaintsXCTF.APIClient.APIRequest", category: "APIRequest")
    
    private static let session: URLSession = {
        let config = URLSessionConfiguration.default
        return URLSession(configuration: config)
    }()
    
    /**
     Handle HTTP GET Requests to the API.  Fetching data is an asynchronous process, so the
     @escaping annotation lets the compiler know that the closure might not get called immediately
     - parameters:
     - url: the HTTP API URL to invoke
     - controller:  UI Controller that the API request originates from
     - completion:  Callback function which is invoked once the GET request is fulfilled
     */
    public static func get(
        withURL url: URL,
        fromController controller: UIViewController?,
        authRequired: Bool = true,
        authToken: String = "Bearer \(UserJWT.jwt)",
        completion: @escaping (String) -> Void
    ) {
        os_log("GET request url %@", log: APIRequest.logTag, type: .debug, url.path)
        
        var urlRequest = URLRequest(url: url)
        
        // add the credentials and accept type to the url request
        urlRequest.addValue("application/json", forHTTPHeaderField: "Accept")
        
        if (authRequired) {
            urlRequest.addValue(authToken, forHTTPHeaderField: "Authorization")
        }
        
        let task = session.dataTask(with: urlRequest) {
            (data, response, error) -> Void in
                
            // Check for any errors
            guard let httpResponse = response as? HTTPURLResponse, error == nil else {
                os_log("Error with GET request.", log: APIRequest.logTag, type: .error)
                os_log("%{public}@", log: APIRequest.logTag, type: .error, String(describing: error))
                return
            }
            
            guard 200 ..< 300 ~= httpResponse.statusCode else {
                handleErrorCode(httpResponse: httpResponse, controller: controller)
                return
            }
        
            // Check the response data
            guard let responseData = data else {
                os_log("Error, did not receive data.", log: APIRequest.logTag, type: .error)
                return
            }
            
            let jsonString: String? = String(data: responseData, encoding: String.Encoding.utf8)
                
            guard let json = jsonString else {
                
                os_log("Error, Map Conversion Failed.", log: APIRequest.logTag, type: .error)
                return
                    
            }
            
            OperationQueue.main.addOperation {
                completion(json)
            }
        }
        task.resume()
    }
    
    /**
     Handle HTTP POST Requests to the API
     - parameters:
     - url: the HTTP API URL to invoke
     - json: JSON to use as the HTTP request body
     - controller:  UI Controller that the API request originates from
     - onError: Callback function which is invoked with the API's error message, before `completion`
     - completion:  Callback function which is invoked once the POST request is fulfilled
     */
    public static func post(
        withURL url: URL,
        andJson json: String,
        fromController controller: UIViewController?,
        authRequired: Bool = true,
        authToken: String = "Bearer \(UserJWT.jwt)",
        onError: ((String?) -> Void)? = nil,
        completion: @escaping (String?) -> Void
    ) {
        os_log("POST request url %@", log: APIRequest.logTag, type: .debug, url.path)
        
        var urlrequest = URLRequest(url: url)
        urlrequest.httpMethod = "POST"
        
        // Get the data for the httpbody from the JSON
        let body: Data = json.data(using: .utf8)!
        urlrequest.httpBody = body
        
        // add the credentials and accept type to the url request
        urlrequest.addValue("application/json", forHTTPHeaderField: "Accept")
        urlrequest.addValue("application/json", forHTTPHeaderField: "Content-Type")
        
        if (authRequired) {
            urlrequest.addValue(authToken, forHTTPHeaderField: "Authorization")
        }
        
        let task = session.dataTask(with: urlrequest) {
            (data, response, error) -> Void in
                
            // Check for any errors
            guard let httpResponse = response as? HTTPURLResponse, error == nil else {
                os_log("Error with POST request.", log: APIRequest.logTag, type: .error)
                os_log("%{public}@", log: APIRequest.logTag, type: .error, String(describing: error))
                return
            }
            
            // Check the response data
            guard let responseData = data else {
                os_log("Error, did not receive data.", log: APIRequest.logTag, type: .error)
                return
            }
                
            let jsonString: String? = String(data: responseData, encoding: String.Encoding.utf8)
            
            guard let json = jsonString else {
                os_log("Error, Map Conversion Failed.", log: APIRequest.logTag, type: .error)
                return
            }
            
            guard 200 ..< 300 ~= httpResponse.statusCode else {
                handleErrorCode(httpResponse: httpResponse, controller: controller)
                
                let errorBody = try? JSONSerialization.jsonObject(with: responseData) as? [String: Any]
                
                OperationQueue.main.addOperation {
                    onError?(errorBody?["error"] as? String)
                    completion(nil)
                }
                
                return
            }
            
            OperationQueue.main.addOperation {
                completion(json)
            }
        }
        task.resume()
    }
    
    /**
     Handle HTTP PUT Requests to the API
     - parameters:
     - url: the HTTP API URL to invoke
     - json: JSON to use as the HTTP request body
     - controller:  UI Controller that the API request originates from
     - completion:  Callback function which is invoked once the PUT request is fulfilled
     */
    public static func put(
        withURL url: URL,
        andJson json: String,
        fromController controller: UIViewController?,
        authRequired: Bool = true,
        authToken: String = "Bearer \(UserJWT.jwt)",
        completion: @escaping (String?) -> Void
    ) {
        os_log("PUT request url %@", log: APIRequest.logTag, type: .debug, url.path)
        
        var urlrequest = URLRequest(url: url)
        urlrequest.httpMethod = "PUT"
        
        // Get the data for the httpbody from the JSON
        let body: Data = json.data(using: .utf8)!
        urlrequest.httpBody = body
        
        // add the credentials and accept type to the url request
        urlrequest.addValue("application/json", forHTTPHeaderField: "Accept")
        urlrequest.addValue("application/json", forHTTPHeaderField: "Content-Type")
        
        if (authRequired) {
            urlrequest.addValue(authToken, forHTTPHeaderField: "Authorization")
        }
        
        let task = session.dataTask(with: urlrequest) {
            (data, response, error) -> Void in
                
            // Check for any errors
            guard let httpResponse = response as? HTTPURLResponse, error == nil else {
                os_log("Error with PUT request.", log: APIRequest.logTag, type: .error)
                os_log("%{public}@", log: APIRequest.logTag, type: .error, String(describing: error))
                return
            }
            
            guard 200 ..< 300 ~= httpResponse.statusCode else {
                handleErrorCode(httpResponse: httpResponse, controller: controller)
                
                OperationQueue.main.addOperation {
                    completion(nil)
                }
                
                return
            }
                
            // Check the response data
            guard let responseData = data else {
                os_log("Error, did not receive data.", log: APIRequest.logTag, type: .error)
                return
            }
                
            let jsonString: String? = String(data: responseData, encoding: String.Encoding.utf8)
            
            guard let json = jsonString else {
                
                os_log("Error, Map Conversion Failed.", log: APIRequest.logTag, type: .error)
                return
                    
            }
                
            OperationQueue.main.addOperation {
                completion(json)
            }
        }
        task.resume()
    }
    
    /**
     Handle HTTP DELETE Requests to the API
     - parameters:
     - url: the HTTP API URL to invoke
     - controller:  UI Controller that the API request originates from
     - completion:  Callback function which is invoked once the DELETE request is fulfilled
     */
    public static func delete(
        withURL url: URL,
        fromController controller: UIViewController?,
        authRequired: Bool = true,
        authToken: String = "Bearer \(UserJWT.jwt)",
        completion: @escaping (Bool) -> Void
    ) {
        os_log("DELETE request url %@", log: APIRequest.logTag, type: .debug, url.path)
        
        var urlrequest = URLRequest(url: url)
        urlrequest.httpMethod = "DELETE"
        
        // add the credentials and accept type to the url request
        urlrequest.addValue("application/json", forHTTPHeaderField: "Accept")
        
        if (authRequired) {
            urlrequest.addValue(authToken, forHTTPHeaderField: "Authorization")
        }
        
        let task = session.dataTask(with: urlrequest) {
            (data, response, error) -> Void in
            
            // Check for any errors
            guard let httpResponse = response as? HTTPURLResponse, error == nil else {
                os_log("Error with DELETE request.", log: APIRequest.logTag, type: .error)
                os_log("%{public}@", log: APIRequest.logTag, type: .error, String(describing: error))
                return
            }
            
            guard 200 ..< 300 ~= httpResponse.statusCode else {
                handleErrorCode(httpResponse: httpResponse, controller: controller)
                
                OperationQueue.main.addOperation {
                    completion(false)
                }
                
                return
            }
            
            guard let _ = data else {
                os_log("Error, Delete Request failed", log: APIRequest.logTag, type: .error)
                return
            }
            os_log("Delete Request Successful!", log: APIRequest.logTag, type: .debug)
            
            OperationQueue.main.addOperation {
                completion(true)
            }
        }
        task.resume()
    }
    
    private static func handleErrorCode(httpResponse: HTTPURLResponse, controller: UIViewController?) {
        os_log(
            "Request returned unexpected error code %@",
            log: APIRequest.logTag,
            type: .error,
            "\(httpResponse.statusCode)"
        )
        
        // The API returns 403 for an invalid token, and is going to return 401 instead
        if [401, 403].contains(httpResponse.statusCode) {
            _ = UserJWT.removeJWT()
            _ = SignedInUser.removeUser()
            
            DispatchQueue.main.async {
                let storyBoard: UIStoryboard = UIStoryboard(name: "Main", bundle: nil)
                let startViewController = storyBoard.instantiateViewController(withIdentifier:
                    "startViewController") as! StartViewController
                controller?.present(startViewController, animated: true, completion: nil)
            }
        }
    }
}
