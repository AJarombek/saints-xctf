//
//  MonthlyCalendarView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Calendar with the miles that a user exercised on every day of a month.
 */
struct MonthlyCalendarView: View {
    let user: User

    @Environment(\.colorScheme) private var colorScheme

    @StateObject private var loader = ActivityLoader()
    @State private var month: CalendarMonth
    @State private var filter = ExerciseFilter()

    private static let dayFormatter = Dates.formatter("MMMM d")

    init(user: User) {
        self.user = user
        _month = State(
            initialValue: CalendarMonth(containing: Dates.today(), startsOnSunday: user.week_start == "sunday"))
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                ExerciseFilterView(filter: $filter)

                HStack(spacing: 16) {
                    monthButton("Previous Month", icon: "chevron.backward", months: -1)
                    Text(month.title)
                        .font(.title3.bold())
                        .frame(minWidth: 170)
                    monthButton("Next Month", icon: "chevron.forward", months: 1)
                }

                calendar
            }
            .padding(.vertical)
        }
        .navigationTitle("Monthly Calendar")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear(perform: load)
        .onChange(of: filter) { _ in load() }
        .onChange(of: month) { _ in load() }
    }

    private var calendar: some View {
        let days = month.days
        let activities = Dictionary(
            loader.activities.compactMap { activity in activity.day.map { ($0, activity) } },
            uniquingKeysWith: { first, _ in first })

        return VStack(spacing: 0) {
            HStack(spacing: 0) {
                ForEach(month.weekdays + ["TOTAL"], id: \.self) {
                    Text($0).font(.system(size: 10)).frame(maxWidth: .infinity)
                }
            }
            .padding(.bottom, 6)

            ForEach(0..<CalendarMonth.weeks, id: \.self) { week in
                let daysOfWeek = Array(days[week * 7..<(week + 1) * 7])

                HStack(spacing: 0) {
                    ForEach(daysOfWeek, id: \.self) { day in
                        dayCell(day, activity: activities[day])
                    }

                    totalCell(week: week + 1, miles: daysOfWeek.compactMap { activities[$0]?.miles }.reduce(0, +))
                }
            }
        }
        .padding(.horizontal, 8)
    }

    private func dayCell(_ day: Date, activity: RangeView?) -> some View {
        cell(miles: activity?.miles, background: background(day, activity: activity))
            .overlay(alignment: .topTrailing) {
                Text("\(Dates.utcCalendar.component(.day, from: day))")
                    .font(.system(size: 9))
                    .padding(3)
            }
            .accessibilityElement()
            .accessibilityLabel(MonthlyCalendarView.dayFormatter.string(from: day))
            .accessibilityValue(activity.map { miles($0.miles) } ?? "")
    }

    private func totalCell(week: Int, miles: Double) -> some View {
        cell(miles: miles, background: Color(.secondarySystemFill))
            .accessibilityElement()
            .accessibilityLabel("Total of week \(week)")
            .accessibilityValue(self.miles(miles))
    }

    private func cell(miles: Double?, background: Color) -> some View {
        VStack(spacing: 0) {
            if let miles = miles {
                Text(String(format: "%.2f", miles))
                Text("Miles")
            }
        }
        .font(.system(size: 10))
        .minimumScaleFactor(0.7)
        .lineLimit(1)
        .padding(.top, 8)
        .frame(maxWidth: .infinity, minHeight: 54)
        .background(background)
        .border(Color(.separator), width: 0.5)
    }

    private func miles(_ miles: Double) -> String {
        return String(format: "%.2f miles", miles)
    }

    private func background(_ day: Date, activity: RangeView?) -> Color {
        if let activity = activity {
            return Color(Constants.getFeelUIColor(activity.feel - 1, colorScheme))
        }

        return month.contains(day) ? .clear : Color(.secondarySystemFill)
    }

    private func monthButton(_ title: String, icon: String, months: Int) -> some View {
        Button {
            month = month.moved(months: months)
        } label: {
            Image(systemName: icon)
                .frame(width: 44, height: 44)
        }
        .foregroundColor(Color(ColorSet.saintsRed.rawValue))
        .accessibilityLabel(title)
    }

    private func load() {
        let days = month.days
        loader.load(user: user, filter: filter, from: days[0], to: days[days.count - 1])
    }
}

struct MonthlyCalendarView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            MonthlyCalendarView(user: User())
        }
    }
}
