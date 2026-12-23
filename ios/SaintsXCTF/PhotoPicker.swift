//
//  PhotoPicker.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import PhotosUI
import SwiftUI

/**
 Lets users choose one photo from their library.  The app only gets the chosen photo, so it doesn't need permission.
 */
struct PhotoPicker: UIViewControllerRepresentable {
    let onPick: (UIImage) -> Void

    @Environment(\.dismiss) private var dismiss

    func makeUIViewController(context: Context) -> PHPickerViewController {
        var configuration = PHPickerConfiguration()
        configuration.filter = .images

        let picker = PHPickerViewController(configuration: configuration)
        picker.delegate = context.coordinator
        return picker
    }

    func updateUIViewController(_ picker: PHPickerViewController, context: Context) {}

    func makeCoordinator() -> Coordinator {
        return Coordinator(self)
    }

    class Coordinator: PHPickerViewControllerDelegate {
        private let parent: PhotoPicker

        init(_ parent: PhotoPicker) {
            self.parent = parent
        }

        func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
            parent.dismiss()

            results.first?.itemProvider.loadObject(ofClass: UIImage.self) { image, _ in
                DispatchQueue.main.async {
                    if let image = image as? UIImage {
                        self.parent.onPick(image)
                    }
                }
            }
        }
    }
}
