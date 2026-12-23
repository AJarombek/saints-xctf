//
//  MembersView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 List of the members of a group, which opens their profiles.
 */
struct MembersView: View {
    let title: String
    let members: [GroupMember]

    private static let dateFormatter = Dates.formatter("MMM dd, yyyy")

    var body: some View {
        List(members, id: \.username) { member in
            NavigationLink(destination: ProfileView(username: member.username)) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("\(member.first ?? "") \(member.last ?? "")").font(.headline)

                    if let date = Dates.timestamp(member.member_since ?? "") {
                        Text("Member since \(MembersView.dateFormatter.string(from: date))")
                            .font(.footnote)
                            .foregroundColor(.secondary)
                    }
                }
                .padding(.vertical, 4)
            }
        }
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct MembersView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            MembersView(title: "Alumni", members: [])
        }
    }
}
