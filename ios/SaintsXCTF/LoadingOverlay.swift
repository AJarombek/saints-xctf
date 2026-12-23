//
//  LoadingOverlay.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

extension View {

    /**
     Show a spinner on top of a view, which can't be used in the meantime.
     - parameters:
     - loading: Whether the spinner is visible
     */
    func loadingOverlay(_ loading: Bool) -> some View {
        disabled(loading)
            .overlay {
                if loading {
                    ProgressView()
                        .controlSize(.large)
                        .padding(30)
                        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))
                }
            }
    }
}
