//
//  ProfileDetailsView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Form for the name and other details of the signed in user.
 */
struct ProfileDetailsView: View {
    @Environment(\.dismiss) private var dismiss

    @State private var details = ProfileDetails(SignedInUser.user)
    @State private var showErrors = false
    @State private var saving = false
    @State private var failed = false

    var body: some View {
        Form {
            Section {
                FormField(
                    title: "First Name", text: $details.first, limit: 30, error: showErrors ? details.firstError : nil)
                FormField(
                    title: "Last Name", text: $details.last, limit: 30, error: showErrors ? details.lastError : nil)
                FormField(title: "Email", text: $details.email, limit: 40, error: showErrors ? details.emailError : nil)
                    .keyboardType(.emailAddress)
                    .autocapitalization(.none)
                FormField(
                    title: "Class Year", text: $details.classYear, limit: 4,
                    error: showErrors ? details.classYearError : nil
                )
                .keyboardType(.numberPad)
                FormField(title: "Location", text: $details.location, limit: 30)
                FormField(title: "Favorite Event", text: $details.favoriteEvent, limit: 20)
            }
            .disableAutocorrection(true)

            Section(header: Text("Description")) {
                TextEditor(text: $details.description)
                    .frame(minHeight: 120)
                    .accessibilityLabel("Description")
                    .onChange(of: details.description) {
                        details.description = $0.safelyLimitedTo(length: 255)
                    }
            }
        }
        .navigationTitle("Edit Profile Details")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            Button("Save", action: save).disabled(saving)
        }
        .loadingOverlay(saving)
        .alert("Failed to Update Profile Details", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Please try again.")
        }
    }

    private func save() {
        let user = SignedInUser.user

        guard details.isValid else {
            showErrors = true
            return
        }

        // The API refuses a user without changes
        guard details != ProfileDetails(user), let changed = details.applied(to: user) else {
            dismiss()
            return
        }

        saving = true
        APIClient.userPutRequest(withUsername: user.username, andUser: changed, fromController: nil) { saved in
            saving = false

            if let saved = saved {
                SignedInUser.update(saved)
                dismiss()
            } else {
                failed = true
            }
        }
    }
}

struct ProfileDetailsView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            ProfileDetailsView()
        }
    }
}
