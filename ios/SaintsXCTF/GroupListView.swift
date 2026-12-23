//
//  GroupListView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 List of all the groups in the team.
 */
struct GroupListView: View {
    private let groups = [
        (name: "wmensxc", title: "Women's Cross Country"),
        (name: "mensxc", title: "Men's Cross Country"),
        (name: "wmenstf", title: "Women's Track & Field"),
        (name: "menstf", title: "Men's Track & Field"),
        (name: "alumni", title: "Alumni"),
    ]

    var body: some View {
        List(groups, id: \.name) { group in
            NavigationLink(destination: GroupView(groupname: group.name, title: group.title)) {
                HStack(spacing: 16) {
                    Image("xctf_logo_large")
                        .resizable()
                        .scaledToFit()
                        .frame(width: 48, height: 48)
                        .accessibilityHidden(true)
                    Text(group.title).font(.headline)
                }
                .foregroundColor(Color(ColorSet.text.rawValue))
                .padding(.vertical, 8)
            }
        }
        .navigationTitle("Groups")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct GroupListView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            GroupListView()
        }
    }
}
