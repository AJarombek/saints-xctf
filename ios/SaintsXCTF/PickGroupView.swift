//
//  PickGroupView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 List of all the teams and their groups, where the signed in user can join and leave them.
 */
struct PickGroupView: View {
    @Environment(\.dismiss) private var dismiss

    @StateObject private var picker = GroupPicker()
    @State private var saving = false
    @State private var failed = false

    var body: some View {
        List(picker.teams, id: \.name) { team in
            Section {
                row(
                    team.title, status: picker.status(team: team.name), selected: picker.isSelected(team: team.name)
                ) {
                    picker.toggle(team: team.name)
                }
                .font(.headline)

                ForEach(picker.teamGroups[team.name] ?? [], id: \.group_name) { group in
                    let key = GroupKey(team_name: team.name, group_name: group.group_name)

                    row(
                        group.group_title, status: picker.status(group: key), selected: picker.isSelected(group: key)
                    ) {
                        picker.toggle(group: key)
                    }
                    .padding(.leading, 12)
                }
            }
        }
        .navigationTitle("Edit Groups")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            Button("Save", action: save).disabled(!picker.hasChanges || saving)
        }
        .loadingOverlay(saving)
        .alert("Your groups aren't saved", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Please try again.")
        }
        .onAppear(perform: picker.load)
    }

    private func row(
        _ title: String, status: String?, selected: Bool, action: @escaping () -> Void
    ) -> some View {
        Button(action: action) {
            HStack {
                VStack(alignment: .leading) {
                    Text(title)
                        .foregroundColor(Color(ColorSet.text.rawValue))

                    if let status = status {
                        Text(status)
                            .font(.subheadline)
                            .foregroundColor(.secondary)
                    }
                }

                Spacer()

                if selected {
                    Image(systemName: "checkmark")
                        .foregroundColor(Color(ColorSet.saintsRed.rawValue))
                }
            }
        }
        .accessibilityLabel(title)
        .accessibilityValue(status ?? "")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func save() {
        saving = true
        let user = SignedInUser.user

        APIClient.userMembershipsPutRequest(
            withUsername: user.username, andChanges: picker.changes, fromController: nil
        ) { saved in
            saving = false

            if saved {
                // Without groups, the profile page loads them again
                user.groups = nil
                SignedInUser.update(user)
                dismiss()
            } else {
                failed = true
            }
        }
    }
}

struct PickGroupView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            PickGroupView()
        }
    }
}
