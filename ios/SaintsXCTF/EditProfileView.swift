//
//  EditProfileView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Menu with the parts of a profile that users can change.
 */
struct EditProfileView: View {
    var body: some View {
        List {
            MenuLink("Details", icon: Image(systemName: "person.crop.circle")) {
                ProfileDetailsView()
            }
            MenuLink("Profile Picture", icon: Image(systemName: "photo")) {
                ProfilePictureView()
            }
            MenuLink("Groups", icon: Image(systemName: "person.2.fill")) {
                PickGroupView()
            }
        }
        .navigationTitle("Edit Profile")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct EditProfileView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            EditProfileView()
        }
    }
}
