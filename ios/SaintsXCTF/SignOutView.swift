//
//  SignOutView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Page to sign out.
 */
struct SignOutView: View {
    var body: some View {
        VStack(spacing: 24) {
            Image("xctf_logo_large")
                .resizable()
                .scaledToFit()
                .frame(width: 120)
                .accessibilityHidden(true)

            Text("Signed in as @\(SignedInUser.user.username ?? "")")

            Button(action: signOut) {
                Text("Sign Out").bold().frame(maxWidth: 240, minHeight: 32)
            }
            .buttonStyle(.borderedProminent)
            .tint(Color(UIColor(Constants.saintsXctfRed)))
            .accessibilityIdentifier("Sign Out Button")
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .pageTitle("Sign Out")
    }

    private func signOut() {
        _ = UserJWT.removeJWT()
        _ = SignedInUser.removeUser()
    }
}

struct SignOutView_Previews: PreviewProvider {
    static var previews: some View {
        SignOutView()
    }
}
