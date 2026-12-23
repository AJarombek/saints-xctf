//
//  PageTitle.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

extension View {
    /**
     Show a title in the red bar at the top of a page.
     */
    func pageTitle(_ title: String) -> some View {
        navigationTitle(title)
            .navigationBarTitleDisplayMode(.inline)
            .modifier(DarkBar())
    }
}

/**
 The bar is red in light mode too, so its buttons always need the colors of dark mode.
 */
private struct DarkBar: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 16.0, *) {
            content
                .toolbarBackground(Color(UIColor(Constants.saintsXctfRed)), for: .navigationBar)
                .toolbarBackground(.visible, for: .navigationBar)
                .toolbarColorScheme(.dark, for: .navigationBar)
        } else {
            content
        }
    }
}
