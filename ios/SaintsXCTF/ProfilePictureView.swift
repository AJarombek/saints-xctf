//
//  ProfilePictureView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Page where the signed in user can choose a new profile picture.
 */
struct ProfilePictureView: View {
    @Environment(\.dismiss) private var dismiss

    @State private var picture: UIImage?
    @State private var choosing = false
    @State private var saving = false
    @State private var failed = false

    var body: some View {
        VStack(spacing: 24) {
            SwiftUI.Group {
                if let picture = picture {
                    Image(uiImage: picture).resizable().scaledToFill()
                } else {
                    UserPicture(user: SignedInUser.user)
                }
            }
            .frame(width: 220, height: 220)
            .clipped()
            .border(Color(UIColor(0xCCCCCC)), width: 2)
            .accessibilityElement()
            .accessibilityLabel("Profile Picture")
            .accessibilityAddTraits(.isImage)

            Button("Choose a Photo") {
                choosing = true
            }
            .buttonStyle(.bordered)
            .tint(Color(ColorSet.saintsRed.rawValue))

            Spacer()
        }
        .padding(.top, 40)
        .frame(maxWidth: .infinity)
        .navigationTitle("Edit Profile Picture")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            Button("Save", action: save).disabled(picture == nil || saving)
        }
        .loadingOverlay(saving)
        .sheet(isPresented: $choosing) {
            PhotoPicker { picture = $0 }.ignoresSafeArea()
        }
        .alert("Profile Picture Not Changed", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Please try again.")
        }
    }

    private func save() {
        guard let picture = picture else {
            return
        }

        saving = true
        UassetClient.uploadProfilePicture(picture, of: SignedInUser.user) { saved in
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

struct ProfilePictureView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            ProfilePictureView()
        }
    }
}
