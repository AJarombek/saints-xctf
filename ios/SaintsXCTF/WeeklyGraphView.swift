//
//  WeeklyGraphView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Bar chart with the miles that a user exercised in the last ten weeks.
 */
struct WeeklyGraphView: View {
    let user: User
    let firstDay: Date

    @Environment(\.colorScheme) private var colorScheme

    @StateObject private var loader = ActivityLoader()
    @State private var filter = ExerciseFilter()

    private static let labelFormatter = Dates.formatter("MMM\nd")
    private static let weekFormatter = Dates.formatter("MMMM d")

    init(user: User) {
        self.user = user
        firstDay = WeeklyMileage.firstDay(today: Dates.today(), startsOnSunday: user.week_start == "sunday")
    }

    var body: some View {
        VStack(spacing: 16) {
            ExerciseFilterView(filter: $filter)
            chart
        }
        .padding(.vertical)
        .navigationTitle("Weekly Graph")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear(perform: load)
        .onChange(of: filter) { _ in load() }
    }

    private var chart: some View {
        let weeks = WeeklyMileage.weeks(of: loader.activities, from: firstDay)
        let mostMiles = max(weeks.map(\.miles).max() ?? 0, 1)

        return HStack(alignment: .bottom, spacing: 4) {
            ForEach(weeks, id: \.start) { week in
                VStack(spacing: 4) {
                    GeometryReader { space in
                        VStack(spacing: 2) {
                            Spacer(minLength: 0)
                            Text(String(format: "%.1f", week.miles))
                                .font(.system(size: 10))
                                .minimumScaleFactor(0.6)
                                .lineLimit(1)
                            RoundedRectangle(cornerRadius: 3)
                                .fill(Color(Constants.getFeelUIColor((week.feel ?? 6) - 1, colorScheme)))
                                .frame(height: max(space.size.height - 20, 0) * week.miles / mostMiles)
                        }
                        .frame(maxWidth: .infinity)
                    }

                    Divider()

                    Text(WeeklyGraphView.labelFormatter.string(from: week.start))
                        .font(.system(size: 10))
                        .multilineTextAlignment(.center)
                }
                .accessibilityElement()
                .accessibilityLabel("Week of \(WeeklyGraphView.weekFormatter.string(from: week.start))")
                .accessibilityValue(String(format: "%.1f miles", week.miles))
            }
        }
        .padding(.horizontal)
        .animation(.default, value: weeks)
    }

    private func load() {
        loader.load(
            user: user, filter: filter, from: firstDay, to: Dates.add(days: WeeklyMileage.weeks * 7 - 1, to: firstDay))
    }
}

struct WeeklyGraphView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            WeeklyGraphView(user: User())
        }
    }
}
