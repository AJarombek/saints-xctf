//
//  LogRow.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 An exercise log in the log feed.  Its color shows how the exercise felt.
 */
struct LogRow: View {
    let log: Log
    let onOpenUser: () -> Void
    let onOpenComments: () -> Void
    let onEdit: () -> Void
    let onDelete: () -> Void

    @Environment(\.colorScheme) private var colorScheme

    private var isOwnLog: Bool {
        return log.username == SignedInUser.user.username
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 2) {
                    Button(log.fullName, action: onOpenUser).font(.headline)
                    Text(log.name ?? "").font(.subheadline)
                }

                Spacer()

                VStack(alignment: .trailing, spacing: 2) {
                    Text(log.dateText).font(.subheadline.bold())
                    Text(log.type?.uppercased() ?? "RUN").font(.caption)
                }

                if isOwnLog {
                    iconButton("Edit Log", icon: "pencil", action: onEdit)
                    iconButton("Delete Log", icon: "trash", action: onDelete)
                }
            }

            VStack(alignment: .leading, spacing: 2) {
                ForEach(log.details, id: \.self) {
                    Text($0)
                }
            }
            .font(.footnote)

            if let description = log.log_description, !description.isEmpty {
                Text(Mentions.linked(description))
                    .font(.footnote)
                    .tint(Color(ColorSet.daryGray.rawValue))
            }

            Divider()

            Button(action: onOpenComments) {
                Text(commentsTitle).font(.subheadline).frame(maxWidth: .infinity)
            }
        }
        .buttonStyle(.borderless)
        .foregroundColor(Color(ColorSet.text.rawValue))
        .padding(12)
        .background(Color(Constants.getFeelUIColor((log.feel ?? 6) - 1, colorScheme)))
        .clipShape(RoundedRectangle(cornerRadius: 10))
        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color(.separator)))
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("Log \(log.log_id ?? 0)")
    }

    private var commentsTitle: String {
        let count = log.comments?.count ?? 0
        return count == 0 ? "Comments" : "Comments (\(count))"
    }

    private func iconButton(_ title: String, icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: icon)
                .font(.footnote.bold())
                .frame(width: 32, height: 32)
                .background(Color(.systemBackground).opacity(0.6), in: Circle())
        }
        .accessibilityLabel(title)
    }
}
