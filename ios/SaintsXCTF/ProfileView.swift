//
//  ProfileView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Profile of a user, with links to their logs.  The signed in user can also change their profile.
 */
struct ProfileView: View {
    // Nothing for the profile of the signed in user
    let username: String?

    @ObservedObject private var signedInUser = SignedInUser.shared
    @State private var otherUser: User?
    @State private var groups: [GroupInfo]?
    @State private var failed = false

    init(username: String? = nil) {
        self.username = username
    }

    private var user: User? {
        return username == nil ? SignedInUser.user : otherUser
    }

    var body: some View {
        List {
            if let user = user {
                Section {
                    header(user)
                }

                Section {
                    MenuLink("Logs", icon: Image(systemName: "figure.run")) {
                        LogFeedView(.user(user))
                    }
                    MenuLink("Monthly Calendar", icon: Image(systemName: "calendar")) {
                        MonthlyCalendarView(user: user)
                    }
                    MenuLink("Weekly Graph", icon: Image(systemName: "chart.bar.xaxis")) {
                        WeeklyGraphView(user: user)
                    }

                    if username == nil {
                        MenuLink("Edit Profile", icon: Image(systemName: "gearshape.fill")) {
                            EditProfileView()
                        }
                        MenuLink("File Report", icon: Image(systemName: "envelope.open.fill")) {
                            ReportView()
                        }
                    }
                }
            } else if failed {
                Text("Can't load the profile of @\(username ?? "").")
                    .foregroundColor(.secondary)
            } else {
                ProgressView().frame(maxWidth: .infinity)
            }
        }
        .navigationTitle(username == nil ? "Profile" : fullName)
        .navigationBarTitleDisplayMode(.inline)
        .onAppear(perform: load)
    }

    private var fullName: String {
        return "\(user?.first ?? "") \(user?.last ?? "")"
    }

    private func header(_ user: User) -> some View {
        HStack(alignment: .top, spacing: 16) {
            UserPicture(user: user)
                .frame(width: 100, height: 100)
                .clipShape(RoundedRectangle(cornerRadius: 8))
                .overlay(RoundedRectangle(cornerRadius: 8).stroke(Color(.separator)))
                .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 4) {
                Text(fullName).font(.headline)
                Text("@\(user.username ?? "")").foregroundColor(.secondary)

                if let groups = groups {
                    let accepted = groups.filter { $0.status == "accepted" }
                    Text(accepted.isEmpty ? "No Groups" : accepted.compactMap(\.group_title).joined(separator: "\n"))
                        .bold()
                        .padding(.vertical, 4)
                }

                ForEach(details(of: user), id: \.self) {
                    Text($0)
                }
            }
            .font(.footnote)
        }
        .padding(.vertical, 8)
    }

    private func details(of user: User) -> [String] {
        let details = [
            ("Class Year", user.class_year.map(String.init)),
            ("Favorite Event", user.favorite_event),
            ("Location", user.location),
        ]

        return details.compactMap { name, value in
            value.flatMap { $0.isEmpty ? nil : "\(name): \($0)" }
        }
    }

    private func load() {
        if let user = user {
            loadGroups(of: user)
        } else if let username = username {
            failed = false
            APIClient.userGetRequest(withUsername: username, fromController: nil, onError: { failed = true }) { user in
                // The API doesn't have a user for every mention
                if user.username?.isEmpty ?? true {
                    failed = true
                } else {
                    otherUser = user
                    loadGroups(of: user)
                }
            }
        }
    }

    private func loadGroups(of user: User) {
        groups = user.groups

        if groups == nil {
            APIClient.userGroupsGetRequest(withUsername: user.username, fromController: nil) {
                user.groups = $0
                groups = $0
            }
        }
    }
}

struct ProfileView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            ProfileView()
        }
    }
}
