//
//  FormField.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Text field in a form, with a label that stays visible while the field has a text.
 */
struct FormField: View {
    let title: String
    @Binding var text: String
    let limit: Int
    var isSecure = false
    var error: String? = nil

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(title)
                    .foregroundColor(Color(ColorSet.tip.rawValue))
                    .frame(width: 150, alignment: .leading)
                    .accessibilityHidden(true)

                input
                    .accessibilityLabel(title)
                    .onChange(of: text) { text = $0.safelyLimitedTo(length: limit) }
            }

            if let error = error {
                Text(error)
                    .font(.caption)
                    .foregroundColor(Color(UIColor(Constants.statusFailure)))
            }
        }
    }

    @ViewBuilder private var input: some View {
        if isSecure {
            SecureField("", text: $text)
        } else {
            TextField("", text: $text)
        }
    }
}
