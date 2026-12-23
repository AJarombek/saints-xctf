//
//  UassetClient.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 4/27/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import UIKit

class UassetClient {
    public static var baseUrl: String {
        switch NetworkEnvironment().environment {
        case .local, .localEmail, .localUITestStub, .development:
            return "https://uasset.saintsxctf.com/dev"
        case .production:
            return "https://uasset.saintsxctf.com/prod"
        }
    }

    /**
     Upload a new profile picture for the signed in user.
     - parameters:
     - picture: The picture to upload
     - user: The signed in user
     - completion: Callback function which is invoked with the changed user, or nothing if uploading failed
     */
    static func uploadProfilePicture(_ picture: UIImage, of user: User, completion: @escaping (User?) -> Void) {
        guard let jpeg = picture.fitted(to: 1000).jpegData(compressionQuality: 0.85),
            let changedUser = User(JSON: user.toJSON())
        else {
            completion(nil)
            return
        }

        FnClient.pictureUploadPostRequest(withUsername: user.username, contentType: "image/jpeg") { upload in
            guard let upload = upload, let url = URL(string: upload.uploadUrl) else {
                completion(nil)
                return
            }

            var request = URLRequest(url: url)
            request.httpMethod = "PUT"
            request.addValue("image/jpeg", forHTTPHeaderField: "Content-Type")

            URLSession.shared.uploadTask(with: request, from: jpeg) { _, response, _ in
                DispatchQueue.main.async {
                    guard (response as? HTTPURLResponse)?.statusCode == 200 else {
                        completion(nil)
                        return
                    }

                    changedUser.profilepic_name = upload.key.components(separatedBy: "/").last
                    APIClient.userPutRequest(
                        withUsername: user.username, andUser: changedUser, fromController: nil, completion: completion)
                }
            }.resume()
        }
    }
}

extension UIImage {

    /**
     Get a smaller version of a picture.  Pictures that are small enough stay the same size.
     - parameters:
     - side: The longest side that the picture can have, in pixels
     */
    func fitted(to side: CGFloat) -> UIImage {
        let factor = min(1, side / (max(size.width, size.height) * scale))
        let newSize = CGSize(width: size.width * scale * factor, height: size.height * scale * factor)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1

        return UIGraphicsImageRenderer(size: newSize, format: format).image { _ in
            draw(in: CGRect(origin: .zero, size: newSize))
        }
    }
}
