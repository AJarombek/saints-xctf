//
//  UserPicture.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Picture of a user or group, or the team logo if there is none.
 */
struct UserPicture: View {
    let url: URL?

    init(user: User) {
        url = user.profilepic_name.flatMap {
            URL(string: "\(UassetClient.baseUrl)/profile/\(user.username ?? "")/\($0)")
        }
    }

    init(group: Group) {
        url = group.grouppic_name.flatMap {
            URL(string: "\(UassetClient.baseUrl)/group/\(group.group_name ?? "")/\($0)")
        }
    }

    var body: some View {
        AsyncImage(url: url) { picture in
            picture.resizable().scaledToFill()
        } placeholder: {
            Image("xctf_logo_large").resizable().scaledToFit().padding(4)
        }
    }
}
