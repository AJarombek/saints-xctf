//
//  SignUpView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Page to sign up with an activation code.
 */
struct SignUpView: View {
    @Environment(\.dismiss) private var dismiss
    @State private var form = SignUpForm()
    @State private var error: String?
    @State private var loading = false
    @State private var signedUp = false

    private static let eula = URL(string: "https://termsfeed.com/eula/ef5f58cef41e72df54c0b73d8ee8be15")!

    var body: some View {
        NavigationView {
            if signedUp {
                welcome
            } else {
                content
            }
        }
        .navigationViewStyle(.stack)
        .interactiveDismissDisabled()
    }

    private var content: some View {
        Form {
            Section {
                FormField(title: "Username", text: $form.username, limit: 30)
                    .textContentType(NetworkEnvironment().credentialType(.username))
                    .autocapitalization(.none)
                FormField(title: "First Name", text: $form.first, limit: 30)
                    .textContentType(.givenName)
                FormField(title: "Last Name", text: $form.last, limit: 30)
                    .textContentType(.familyName)
                FormField(title: "Email", text: $form.email, limit: 40)
                    .textContentType(.emailAddress)
                    .keyboardType(.emailAddress)
                    .autocapitalization(.none)
            }

            Section {
                FormField(title: "Password", text: $form.password, limit: 40, isSecure: true)
                FormField(title: "Confirm Password", text: $form.confirmPassword, limit: 40, isSecure: true)
            }
            .textContentType(NetworkEnvironment().credentialType(.newPassword))

            Section {
                FormField(title: "Activation Code", text: $form.activationCode, limit: 6)
                    .autocapitalization(.none)
            }

            Section {
                Toggle("I have read and agree to the SaintsXCTF EULA", isOn: $form.acceptedEula)
                    .tint(Color(UIColor(Constants.saintsXctfRed)))
                Link("Read the SaintsXCTF EULA", destination: SignUpView.eula)
                    .foregroundColor(Color(ColorSet.saintsRed.rawValue))
            }
        }
        .disableAutocorrection(true)
        .loadingOverlay(loading)
        .alert("Can't Sign Up", isPresented: Binding(get: { error != nil }, set: { _ in error = nil })) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(error ?? "")
        }
        .pageTitle("Sign Up")
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancel") { dismiss() }
            }
            ToolbarItem(placement: .confirmationAction) {
                Button("Submit", action: submit)
            }
        }
    }

    private var welcome: some View {
        VStack(spacing: 24) {
            Image("xctf_logo_large")
                .resizable()
                .scaledToFit()
                .frame(width: 160)
                .accessibilityHidden(true)

            Text("Welcome to SaintsXCTF!").font(.title2.bold())

            Button {
                dismiss()
            } label: {
                Text("Log In").bold().frame(maxWidth: 240, minHeight: 32)
            }
            .buttonStyle(.borderedProminent)
            .tint(Color(UIColor(Constants.saintsXctfRed)))
        }
        .navigationBarHidden(true)
    }

    private func submit() {
        UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
        error = form.error

        guard error == nil else {
            return
        }

        let user = form.user
        var apiError: String?
        loading = true

        APIClient.userPostRequest(withUser: user, onError: { apiError = $0 }) { created in
            loading = false

            if created?.username == user.username {
                signedUp = true
            } else {
                error = apiError ?? "Internal Error.  Try Again."
            }
        }
    }
}

struct SignUpView_Previews: PreviewProvider {
    static var previews: some View {
        SignUpView()
    }
}
