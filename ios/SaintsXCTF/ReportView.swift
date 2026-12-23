//
//  ReportView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 Form for a report to the administrator of the application.
 */
struct ReportView: View {
    @Environment(\.dismiss) private var dismiss

    @State private var report = ""
    @State private var sending = false
    @State private var sent = false
    @State private var failed = false
    @FocusState private var editing: Bool

    private var isEmpty: Bool {
        return report.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    var body: some View {
        Form {
            Section(footer: Text("Send report to admin <andrew@jarombek.com>")) {
                TextEditor(text: $report)
                    .frame(minHeight: 240)
                    .accessibilityLabel("Report")
                    .focused($editing)
            }
        }
        .navigationTitle("File Report")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            Button("Submit", action: submit).disabled(isEmpty || sending)
        }
        .loadingOverlay(sending)
        .alert("Report Submitted", isPresented: $sent) {
            Button("Continue") {
                dismiss()
            }
        }
        .alert("Failed to Submit Report", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Please try again.")
        }
    }

    private func submit() {
        editing = false
        sending = true
        let user = SignedInUser.user

        FnClient.emailReportPostRequest(firstName: user.first ?? "", lastName: user.last ?? "", report: report) {
            result in
            sending = false

            if result?.result ?? false {
                sent = true
            } else {
                failed = true
            }
        }
    }
}

struct ReportView_Previews: PreviewProvider {
    static var previews: some View {
        NavigationView {
            ReportView()
        }
    }
}
