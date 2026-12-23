//
//  EditExerciseLogView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 9/3/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import SwiftUI

struct EditExerciseLogView: View {
    let onSave: (Log) -> Void

    @StateObject private var existingLog: ExistingLog
    @StateObject private var log: ExerciseLog

    @StateObject private var meta = ExerciseLogMeta(isExisting: true)
    @StateObject private var createLog = CreateExerciseLog()
    @StateObject private var form = ExerciseLogForm()

    /**
     - parameters:
     - log: The log to edit
     - onSave: Callback function which is invoked with the new version of the log
     */
    init(log: Log, onSave: @escaping (Log) -> Void) {
        self.onSave = onSave
        _existingLog = StateObject(wrappedValue: ExistingLog(log))
        _log = StateObject(wrappedValue: ExerciseLog(log))
    }

    var body: some View {
        ExerciseLogView(log: log, meta: meta, createLog: createLog, form: form)
            .environmentObject(existingLog)
            .navigationBarTitleDisplayMode(.inline)
            .onAppear(perform: {
                if !meta.existingLogInitialized {
                    form.displayedTime = log.time
                }
            })
            .onReceive(existingLog.$log.dropFirst()) { saved in
                if let saved = saved {
                    onSave(saved)
                }
            }
    }
}

struct EditExerciseLogView_Previews: PreviewProvider {
    static var previews: some View {
        EditExerciseLogView(log: Log()) { _ in }
            .previewDisplayName("Default")

        EditExerciseLogView(log: Log()) { _ in }
            .environment(\.colorScheme, .dark)
            .previewDisplayName("Dark Mode")
    }
}
