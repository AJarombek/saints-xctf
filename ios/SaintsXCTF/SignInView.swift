//
//  SignInView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Page to sign in, with a link to sign up.
 */
struct SignInView: View {
    @State private var username = ""
    @State private var password = ""
    @State private var error: String?
    @State private var loading = false
    @State private var signingUp = false
    @FocusState private var focus: Field?

    private enum Field {
        case username
        case password
    }

    private static let connectionError = "Can't reach SaintsXCTF. Try again later."

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                Text("SaintsXCTF")
                    .font(.largeTitle.bold())
                    .accessibilityAddTraits(.isHeader)

                field {
                    TextField("Username", text: $username)
                        .textContentType(NetworkEnvironment().credentialType(.username))
                        .focused($focus, equals: .username)
                        .submitLabel(.next)
                        .onSubmit { focus = .password }
                }

                field {
                    SecureField("Password", text: $password)
                        .textContentType(NetworkEnvironment().credentialType(.password))
                        .focused($focus, equals: .password)
                        .submitLabel(.go)
                        .onSubmit(signIn)
                }

                if let error = error {
                    Text(error)
                        .font(.footnote)
                        .foregroundColor(Color(UIColor(Constants.statusFailure)))
                }

                Button(action: signIn) {
                    Text("Log In").bold().frame(maxWidth: .infinity, minHeight: 32)
                }
                .buttonStyle(.borderedProminent)
                .tint(Color(UIColor(Constants.saintsXctfRed)))

                Button("Sign Up") {
                    signingUp = true
                }
                .foregroundColor(Color(ColorSet.text.rawValue))
            }
            .padding(24)
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 16))
            .frame(maxWidth: 420)
            .padding(24)
            .padding(.top, 80)
        }
        .frame(maxWidth: .infinity)
        .background {
            Image("Background").resizable().scaledToFill().ignoresSafeArea().accessibilityHidden(true)
        }
        .loadingOverlay(loading)
        .sheet(isPresented: $signingUp) {
            SignUpView()
        }
    }

    private func field<Input: View>(@ViewBuilder input: () -> Input) -> some View {
        input()
            .autocapitalization(.none)
            .disableAutocorrection(true)
            .padding(12)
            .background(Color(.systemBackground), in: RoundedRectangle(cornerRadius: 8))
    }

    private func signIn() {
        focus = nil
        error = nil

        if username.isEmpty {
            error = "Please Enter a Username"
        } else if password.isEmpty {
            error = "Please Enter a Password"
        } else {
            loading = true

            AuthClient.tokenPostRequest(withUsername: username, password: password) { result in
                guard let token = result?.result else {
                    stop(error: SignInView.connectionError)
                    return
                }

                // The result is an empty text if the password is wrong
                guard token.split(separator: ".").count == 3 else {
                    stop(error: "Invalid Username/Password Entered")
                    return
                }

                UserJWT.jwt = token
                _ = UserJWT.saveJWT()
                loadUser()
            }
        }
    }

    private func loadUser() {
        APIClient.userGetRequest(withUsername: username, onError: { stop(error: SignInView.connectionError) }) { user in
            if user.username?.isEmpty ?? true {
                stop(error: "Invalid Username Entered")
            } else {
                // This replaces the page with the tabs
                SignedInUser.user = user
                _ = SignedInUser.saveUser()
            }
        }
    }

    private func stop(error: String) {
        loading = false
        self.error = error
    }
}

struct SignInView_Previews: PreviewProvider {
    static var previews: some View {
        SignInView()
    }
}
