//
//  ExerciseLogView.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 8/25/21.
//  Copyright © 2021 Andy Jarombek. All rights reserved.
//

import SwiftUI

struct ExerciseLogView: View {
    @EnvironmentObject var existingLog: ExistingLog

    @ObservedObject var log: ExerciseLog
    @ObservedObject var meta: ExerciseLogMeta
    @ObservedObject var createLog: CreateExerciseLog
    @ObservedObject var form: ExerciseLogForm

    var body: some View {
        ScrollView {
            VStack(alignment: .leading) {
                ExerciseLogFormView(log: log, meta: meta, createLog: createLog, form: form)
            }
            .padding()
        }
        .pageTitle(meta.isExistingLog ? "Edit Exercise Log" : "Create Exercise Log")
        .alert(
            meta.isExistingLog
                ? "An unexpected error occurred while updating the exercise log."
                : "An unexpected error occurred while creating an exercise log.",
            isPresented: $createLog.error
        ) {
            Button("Cancel", role: .cancel) {}
            Button("Try Again", action: tryAgain)
        }
        .progressViewStyle(
            CircularProgressViewStyle(tint: Color(UIColor(Constants.saintsXctfRed)))
        )
    }

    private func tryAgain() {
        // Wait until the alert is closed.  Otherwise, a new alert isn't shown.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
            if meta.isExistingLog {
                createLog.updateExerciseLog(newLog: log, existingLog: existingLog.log ?? Log()) {
                    existingLog.log = $0
                }
            } else {
                createLog.createExerciseLog(exerciseLog: log) {
                    log.reset()
                    form.reset()
                }
            }
        }
    }
}

struct ExerciseLogView_Previews: PreviewProvider {
    static let previewAllDevices = false

    static var previews: some View {
        if previewAllDevices {
            ForEach(Devices.IPhonesSupported, id: \.self) { deviceName in
                ExerciseLogView(
                    log: ExerciseLog(),
                    meta: ExerciseLogMeta(isExisting: false),
                    createLog: CreateExerciseLog(),
                    form: ExerciseLogForm()
                )
                .previewDevice(PreviewDevice(rawValue: deviceName))
                .previewDisplayName("Default")

                ExerciseLogView(
                    log: ExerciseLog(),
                    meta: ExerciseLogMeta(isExisting: false),
                    createLog: CreateExerciseLog(),
                    form: ExerciseLogForm()
                )
                .previewDevice(PreviewDevice(rawValue: deviceName))
                .environment(\.colorScheme, .dark)
                .previewDisplayName("Dark Mode")
            }
        } else {
            ExerciseLogView(
                log: ExerciseLog(),
                meta: ExerciseLogMeta(isExisting: false),
                createLog: CreateExerciseLog(),
                form: ExerciseLogForm()
            )
            .previewDisplayName("Default")

            ExerciseLogView(
                log: ExerciseLog(),
                meta: ExerciseLogMeta(isExisting: false),
                createLog: CreateExerciseLog(),
                form: ExerciseLogForm()
            )
            .environment(\.colorScheme, .dark)
            .previewDisplayName("Dark Mode")
        }
    }
}
