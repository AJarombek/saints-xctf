//
//  GroupView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Overview of a group, with links to its logs, leaderboard and members.
 */
struct GroupView: View {
    let groupname: String
    let title: String

    @State private var group: Group?
    @State private var members: [GroupMember]?
    @State private var failed = false

    private static let team = "saintsxctf"

    var body: some View {
        List {
            if let group = group, let members = members {
                Section {
                    header(group, memberCount: members.count)
                }

                Section {
                    MenuLink("Logs", icon: Image(systemName: "figure.run")) {
                        LogFeedView(.group(group))
                    }
                    MenuLink("Leaderboard", icon: Image(systemName: "list.number")) {
                        LeaderboardView(group: group)
                    }
                    MenuLink("Members", icon: Image(systemName: "person.2.fill")) {
                        MembersView(title: title, members: members)
                    }
                }
            } else if failed {
                Text("Can't load the group. Pull down to try again.").foregroundColor(.secondary)
            } else {
                ProgressView().frame(maxWidth: .infinity)
            }
        }
        .refreshable { load() }
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
        .onAppear {
            if group == nil || members == nil {
                load()
            }
        }
    }

    private func header(_ group: Group, memberCount: Int) -> some View {
        HStack(alignment: .top, spacing: 16) {
            UserPicture(group: group)
                .frame(width: 100, height: 100)
                .clipShape(RoundedRectangle(cornerRadius: 8))
                .overlay(RoundedRectangle(cornerRadius: 8).stroke(Color(.separator)))
                .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 8) {
                Text(group.group_title ?? title).font(.headline)
                Text("Members: \(memberCount)").bold()

                if let description = group.group_description, !description.isEmpty {
                    Text(description)
                }
            }
            .font(.footnote)
        }
        .padding(.vertical, 8)
    }

    private func load() {
        failed = false

        APIClient.groupGetRequest(
            withGroupname: groupname, inTeam: GroupView.team, fromController: nil, onError: { failed = true }
        ) {
            group = $0
        }

        APIClient.groupMembersGetRequest(
            withGroupname: groupname, inTeam: GroupView.team, fromController: nil, onError: { failed = true }
        ) {
            members = ($0 ?? []).filter { $0.status == "accepted" }
        }
    }
}

struct GroupView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            GroupView(groupname: "alumni", title: "Alumni")
        }
    }
}
