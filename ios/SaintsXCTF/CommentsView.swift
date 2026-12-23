//
//  CommentsView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 The comments on an exercise log, with a field to write a new one.
 */
struct CommentsView: View {
    let log: Log

    @State private var comments: [Comment]
    @State private var newComment = ""
    @State private var sending = false
    @State private var failed = false
    @State private var username: String?
    @FocusState private var writing: Bool

    private static let dateFormatter = Dates.formatter("MMM dd, yyyy h:mm a", timeZone: .current)

    init(log: Log) {
        self.log = log
        _comments = State(initialValue: log.comments ?? [])
    }

    private var text: String {
        return newComment.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    var body: some View {
        List {
            Section {
                HStack {
                    TextField("Comment", text: $newComment)
                        .focused($writing)
                        .submitLabel(.send)
                        .onSubmit(send)
                        .onChange(of: newComment) { newComment = $0.safelyLimitedTo(length: 1000) }

                    Button("Send", action: send)
                        .accessibilityLabel("Send Comment")
                        .buttonStyle(.borderless)
                        .tint(Color(ColorSet.saintsRed.rawValue))
                        .disabled(text.isEmpty)
                }
            }

            Section {
                ForEach(Array(comments.enumerated()), id: \.offset) { _, comment in
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text("\(comment.first ?? "") \(comment.last ?? "")").font(.headline)
                            Spacer()
                            Text(date(of: comment)).font(.caption).foregroundColor(.secondary)
                        }

                        Text(Mentions.linked(comment.content ?? ""))
                            .font(.subheadline)
                            .tint(Color(ColorSet.saintsRed.rawValue))
                    }
                    .padding(.vertical, 4)
                }
            }
        }
        .navigationTitle("Comments")
        .navigationBarTitleDisplayMode(.inline)
        .loadingOverlay(sending)
        .environment(\.openURL, OpenURLAction(handler: open))
        .background(userLink)
        .alert("Failed to Create a New Comment", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Please try again.")
        }
    }

    private var userLink: some View {
        NavigationLink(isActive: Binding(get: { username != nil }, set: { if !$0 { username = nil } })) {
            if let username = username {
                ProfileView(username: username)
            }
        } label: {
            EmptyView()
        }
        .hidden()
    }

    private func date(of comment: Comment) -> String {
        return Dates.timestamp(comment.time ?? "").map(CommentsView.dateFormatter.string) ?? ""
    }

    private func open(_ url: URL) -> OpenURLAction.Result {
        username = Mentions.username(in: url)
        return username == nil ? .systemAction : .handled
    }

    private func send() {
        guard !text.isEmpty else {
            return
        }

        let user = SignedInUser.user
        let comment = Comment()
        comment.content = text
        comment.log_id = log.log_id
        comment.username = user.username
        comment.first = user.first
        comment.last = user.last

        writing = false
        sending = true

        APIClient.commentPostRequest(withComment: comment, fromController: nil) { created in
            sending = false

            if let created = created {
                comments.insert(created, at: 0)
                log.comments = comments
                newComment = ""
            } else {
                failed = true
            }
        }
    }
}

struct CommentsView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            CommentsView(log: Log())
        }
    }
}
