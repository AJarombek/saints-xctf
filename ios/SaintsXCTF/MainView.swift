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
    var body: some View {
        TabView {
            tab("Home", icon: "house.fill") { LogFeedView(.everybody) }
            tab("Profile", icon: "person") { ProfileView() }
            tab("New Log", icon: "plus.circle.fill") { CreateExerciseLogView() }
            tab("Groups", icon: "person.2.fill") { GroupListView() }
            tab("Sign Out", icon: "rectangle.portrait.and.arrow.forward") { SignOutView() }
        }
        .accentColor(Color(ColorSet.saintsRed.rawValue))
    }

    private func tab<Page: View>(_ title: String, icon: String, @ViewBuilder page: () -> Page) -> some View {
        NavigationView(content: page)
            .navigationViewStyle(.stack)
            .tabItem {
                Label(title, systemImage: icon)
            }
    }
}

struct MainView_Previews: PreviewProvider {
    static var previews: some View {
        MainView()
    }
}
