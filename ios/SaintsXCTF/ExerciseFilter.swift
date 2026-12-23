//
//  ExerciseFilter.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 The types of exercises that a page shows.
 */
struct ExerciseFilter: Equatable {
    var run = true
    var bike = false
    var swim = false
    var other = false

    /**
     The filter in the format of the API, for example "rb" for runs and bike rides
     */
    var code: String {
        return (run ? "r" : "") + (bike ? "b" : "") + (swim ? "s" : "") + (other ? "o" : "")
    }
}

/**
 Buttons to choose types of exercises.
 */
struct ExerciseFilterView: View {
    @Binding var filter: ExerciseFilter

    var body: some View {
        HStack(spacing: 0) {
            button("Run", isOn: $filter.run)
            button("Bike", isOn: $filter.bike)
            button("Swim", isOn: $filter.swim)
            button("Other", isOn: $filter.other)
        }
        .clipShape(RoundedRectangle(cornerRadius: 8))
        .padding(.horizontal)
    }

    private func button(_ title: String, isOn: Binding<Bool>) -> some View {
        Button {
            isOn.wrappedValue.toggle()
        } label: {
            Text(title)
                .frame(maxWidth: .infinity, minHeight: 36)
                .foregroundColor(isOn.wrappedValue ? .white : Color(ColorSet.text.rawValue))
                .background(isOn.wrappedValue ? Color(UIColor(Constants.saintsXctfRed)) : Color(.secondarySystemFill))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(isOn.wrappedValue ? .isSelected : [])
    }
}
