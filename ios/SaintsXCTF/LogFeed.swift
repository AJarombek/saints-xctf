//
//  LogFeed.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 The newest logs of everybody, a user or a group.  Older logs are loaded when they're needed.
 */
class LogFeed: ObservableObject {

    enum Source {
        case everybody
        case user(User)
        case group(Group)

        var title: String {
            switch self {
            case .everybody: return "Home"
            case .user(let user): return "\(user.first ?? "") \(user.last ?? "")"
            case .group(let group): return group.group_title ?? ""
            }
        }
    }

    private static let pageSize = 25

    // How many logs before the last one the next page is loaded
    private static let loadAhead = 4

    let source: Source

    @Published private(set) var logs: [Log] = []
    @Published private(set) var loading = false
    @Published private(set) var failed = false

    private var offset = 0
    private var hasMore = true

    // Changes with every request, so a slow answer can't replace the logs of a newer request
    private var latestRequest = 0

    init(_ source: Source) {
        self.source = source
    }

    /**
     Load the first page, unless there already are logs.
     */
    func start() {
        if logs.isEmpty {
            loadPage()
        }
    }

    /**
     Load the next page if a log is one of the last ones.
     - parameters:
     - log: A log that became visible
     */
    func loadMore(after log: Log) {
        if logs.suffix(LogFeed.loadAhead).contains(where: { $0.log_id == log.log_id }) {
            loadPage()
        }
    }

    /**
     Replace all the logs with the newest ones.
     */
    @MainActor
    func refresh() async {
        await withCheckedContinuation { continuation in
            request(offset: 0) {
                continuation.resume()
            }
        }
    }

    func delete(_ log: Log, onError: @escaping () -> Void) {
        guard let id = log.log_id else {
            return
        }

        APIClient.logDeleteRequest(withLogID: id, fromController: nil) { deleted in
            if deleted {
                self.logs.removeAll { $0.log_id == id }
                self.offset -= 1
            } else {
                onError()
            }
        }
    }

    /**
     Show the new version of a log
     */
    func replace(_ log: Log) {
        if let index = logs.firstIndex(where: { $0.log_id == log.log_id }) {
            log.comments = log.comments ?? logs[index].comments
            logs[index] = log
        }
    }

    private func loadPage() {
        if hasMore && !loading {
            request(offset: offset) {}
        }
    }

    private func request(offset: Int, completion: @escaping () -> Void) {
        let (type, parameter) = parameters
        latestRequest += 1
        let request = latestRequest
        loading = true

        APIClient.logfeedGetRequest(
            withParamType: type,
            sortParam: parameter,
            limit: LogFeed.pageSize,
            offset: offset,
            fromController: nil,
            onError: {
                if request == self.latestRequest {
                    self.loading = false
                    self.failed = true
                }
                completion()
            }
        ) { page in
            defer { completion() }

            guard request == self.latestRequest else {
                return
            }

            // Logs move to the next page when somebody creates a log, so a page can have logs that are already there
            let known = offset == 0 ? [] : Set(self.logs.map(\.log_id))
            self.logs = (offset == 0 ? [] : self.logs) + page.filter { !known.contains($0.log_id) }
            self.offset = offset + LogFeed.pageSize
            self.hasMore = page.count == LogFeed.pageSize
            self.loading = false
            self.failed = false
        }
    }

    private var parameters: (type: String, parameter: String) {
        switch source {
        case .everybody: return ("all", "all")
        case .user(let user): return ("user", user.username)
        case .group(let group): return ("group", String(group.id))
        }
    }
}
