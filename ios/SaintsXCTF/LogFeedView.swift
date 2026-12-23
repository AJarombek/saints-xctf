//
//  LogFeedView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 List of the newest logs, which loads older ones while scrolling.
 */
struct LogFeedView: View {
    @StateObject private var feed: LogFeed
    @State private var page: Page?
    @State private var logToDelete: Log?
    @State private var deletingFailed = false

    /**
     The pages that a log leads to
     */
    private enum Page {
        case user(String)
        case comments(Log)
        case edit(Log)
    }

    init(_ source: LogFeed.Source) {
        _feed = StateObject(wrappedValue: LogFeed(source))
    }

    var body: some View {
        List {
            ForEach(feed.logs, id: \.log_id) { log in
                LogRow(
                    log: log,
                    onOpenUser: { page = .user(log.username) },
                    onOpenComments: { page = .comments(log) },
                    onEdit: { page = .edit(log) },
                    onDelete: { logToDelete = log }
                )
                .onAppear { feed.loadMore(after: log) }
            }
            .listRowSeparator(.hidden)
            .listRowInsets(EdgeInsets(top: 4, leading: 8, bottom: 4, trailing: 8))
            .listRowBackground(Color.clear)

            footer
        }
        .listStyle(.plain)
        .refreshable { await feed.refresh() }
        .environment(\.openURL, OpenURLAction(handler: open))
        .background(pageLink)
        .navigationTitle(feed.source.title)
        .navigationBarTitleDisplayMode(.inline)
        .onAppear(perform: feed.start)
        .alert(
            "Delete Log", isPresented: Binding(get: { logToDelete != nil }, set: { _ in logToDelete = nil }),
            presenting: logToDelete
        ) { log in
            Button("Delete", role: .destructive) {
                feed.delete(log) { deletingFailed = true }
            }
            Button("Cancel", role: .cancel) {}
        } message: { _ in
            Text("Are you sure you would like to permanently delete this log?")
        }
        .alert("Failed to Delete Log", isPresented: $deletingFailed) {
            Button("OK", role: .cancel) {}
        }
    }

    private var footer: some View {
        SwiftUI.Group {
            if feed.loading {
                ProgressView()
            } else if feed.failed {
                Text("Can't load the logs. Pull down to try again.")
            } else if feed.logs.isEmpty {
                Text("No logs yet")
            }
        }
        .foregroundColor(.secondary)
        .frame(maxWidth: .infinity)
        .listRowSeparator(.hidden)
        .listRowBackground(Color.clear)
    }

    private var pageLink: some View {
        NavigationLink(isActive: Binding(get: { page != nil }, set: { if !$0 { page = nil } })) {
            switch page {
            case .user(let username): ProfileView(username: username)
            case .comments(let log): CommentsView(log: log)
            case .edit(let log): EditExerciseLogView(log: log, onSave: feed.replace)
            case nil: EmptyView()
            }
        } label: {
            EmptyView()
        }
        .hidden()
    }

    private func open(_ url: URL) -> OpenURLAction.Result {
        guard let username = Mentions.username(in: url) else {
            return .systemAction
        }

        page = .user(username)
        return .handled
    }
}

struct LogFeedView_Previews: PreviewProvider {
    static var previews: some View {
        LogFeedView(.everybody)
    }
}
