//
//  SaintsXCTFApp.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

@main
struct SaintsXCTFApp: App {

    init() {
        let bar = UINavigationBarAppearance()
        bar.configureWithOpaqueBackground()
        bar.backgroundColor = UIColor(Constants.saintsXctfRed)
        bar.titleTextAttributes = [.foregroundColor: UIColor.white]

        UINavigationBar.appearance().standardAppearance = bar
        UINavigationBar.appearance().scrollEdgeAppearance = bar
        UINavigationBar.appearance().compactAppearance = bar
        UINavigationBar.appearance().tintColor = .white
        // Makes the texts of the status bar white
        UINavigationBar.appearance().barStyle = .black
    }

    var body: some Scene {
        WindowGroup {
            RootView()
        }
    }
}

/**
 Shows the tabs to users who are signed in, and the sign in page to others.
 */
struct RootView: View {
    @ObservedObject private var signedInUser = SignedInUser.shared
    @State private var started = false

    var body: some View {
        ZStack {
            if !started {
                Color("BackgroundColor").ignoresSafeArea()
            } else if signedInUser.isSignedIn {
                MainView()
            } else {
                SignInView()
            }
        }
        .onAppear(perform: start)
    }

    /**
     Continue with the user from the last time.  This isn't done when the app is created, because iOS can do that before
     the phone is unlocked, and then the saved user can't be read.
     */
    private func start() {
        guard !started else {
            return
        }

        SignedInUser.restore()
        _ = UserJWT()
        started = true
    }
}
