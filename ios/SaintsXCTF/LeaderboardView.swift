//
//  LeaderboardView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 The members of a group with the most miles, for the chosen time and types of exercises.
 */
struct LeaderboardView: View {
    let group: Group

    @State private var interval = Leaderboard.Interval.all
    @State private var filter = ExerciseFilter()
    @State private var items: [Leaderboard.Interval: [LeaderboardItem]] = [:]
    @State private var failed: Set<Leaderboard.Interval> = []

    var body: some View {
        VStack(spacing: 12) {
            Picker("Time", selection: $interval) {
                ForEach(Leaderboard.Interval.allCases) {
                    Text($0.title).tag($0)
                }
            }
            .pickerStyle(.segmented)
            .padding(.horizontal)

            ExerciseFilterView(filter: $filter)

            content
        }
        .padding(.top)
        .navigationTitle(group.group_title ?? "")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { load(interval) }
        .onChange(of: interval, perform: load)
    }

    private var content: some View {
        List {
            if let items = items[interval] {
                let entries = Leaderboard(items, filter: filter).entries

                if entries.isEmpty {
                    Text("No exercises yet").foregroundColor(.secondary)
                }

                ForEach(Array(entries.enumerated()), id: \.element.username) { index, entry in
                    HStack {
                        Text("\(index + 1)").foregroundColor(.secondary).frame(minWidth: 28, alignment: .leading)
                        Text(entry.name).font(.headline)
                        Spacer()
                        Text(String(format: "%.2f miles", entry.miles)).monospacedDigit()
                    }
                    .accessibilityElement(children: .combine)
                }
            } else if failed.contains(interval) {
                Text("Can't load the leaderboard. Pull down to try again.").foregroundColor(.secondary)
            } else {
                ProgressView().frame(maxWidth: .infinity)
            }
        }
        .listStyle(.plain)
        .refreshable { request(interval) }
    }

    private func load(_ interval: Leaderboard.Interval) {
        if items[interval] == nil {
            request(interval)
        }
    }

    private func request(_ interval: Leaderboard.Interval) {
        failed.remove(interval)

        APIClient.groupLeaderboardGetRequest(
            withGroupId: group.id,
            inInterval: interval == .all ? nil : interval.rawValue,
            fromController: nil,
            onError: { failed.insert(interval) }
        ) { leaderboard in
            if let leaderboard = leaderboard {
                items[interval] = leaderboard
            } else {
                failed.insert(interval)
            }
        }
    }
}
