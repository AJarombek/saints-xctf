//
//  MenuLink.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Row in a list which opens another page.
 */
struct MenuLink<Destination: View>: View {
    let title: String
    let icon: Image
    let destination: Destination

    init(_ title: String, icon: Image, @ViewBuilder destination: () -> Destination) {
        self.title = title
        self.icon = icon
        self.destination = destination()
    }

    var body: some View {
        NavigationLink(destination: destination) {
            Label {
                Text(title).foregroundColor(Color(ColorSet.text.rawValue))
            } icon: {
                icon.foregroundColor(Color(ColorSet.saintsRed.rawValue))
            }
            .padding(.vertical, 4)
        }
    }
}
