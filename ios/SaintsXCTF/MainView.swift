//
//  MainView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 The tabs of the app.
 */
struct MainView: View {
    @State private var selected = Page.home

    private enum Page {
        case home
        case profile
        case newLog
        case groups
        case signOut
    }

    var body: some View {
        TabView(selection: $selected) {
            tab(.home, "Home", icon: "house.fill") { LogFeedView(.everybody) }
            tab(.profile, "Profile", icon: "person") { ProfileView() }
            tab(.newLog, "New Log", icon: "plus.circle.fill") { CreateExerciseLogView { selected = .home } }
            tab(.groups, "Groups", icon: "person.2.fill") { GroupListView() }
            tab(.signOut, "Sign Out", icon: "rectangle.portrait.and.arrow.forward") { SignOutView() }
        }
        .accentColor(Color(ColorSet.saintsRed.rawValue))
    }

    private func tab<Content: View>(
        _ page: Page, _ title: String, icon: String, @ViewBuilder content: () -> Content
    ) -> some View {
        NavigationView(content: content)
            .navigationViewStyle(.stack)
            .tabItem {
                Label(title, systemImage: icon)
            }
            .tag(page)
    }
}

struct MainView_Previews: PreviewProvider {
    static var previews: some View {
        MainView()
    }
}
