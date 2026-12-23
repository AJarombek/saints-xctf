//
//  LogTableViewCell.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 8/26/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import UIKit
import os.log
import PopupDialog

/**
 Class representing a cell in the log table view.  Displays an exercise log.
 - Important:
 ## Extends the following class:
 - UITableViewCell: provides methods for managing a table view cell
 */
class LogTableViewCell: UITableViewCell {

    let logTag = OSLog(subsystem: "SaintsXCTF.App.LogTableViewCell", category: "LogTableViewCell")
    var mainViewController: MainViewController? = nil
    var log: Log? = nil
    var index: Int? = nil

    @IBOutlet weak var userLabel: UITextView!
    @IBOutlet weak var dateLabel: UITextView!
    @IBOutlet weak var nameLabel: UITextView!
    @IBOutlet weak var typeLabel: UITextView!
    @IBOutlet weak var descriptionLabel: UITextView!
    @IBOutlet weak var commentsButton: UIButton!
    @IBOutlet weak var deleteButton: UIButton!
    @IBOutlet weak var editButton: UIButton!

    // The space right of the date, and how much wider the label of the user is than the date
    @IBOutlet weak var dateTrailing: NSLayoutConstraint!
    @IBOutlet weak var extraUserWidth: NSLayoutConstraint!

    // Add padding to the cell
    override var frame: CGRect {
        get {
            return super.frame
        }
        set {
            var frame = newValue
            frame.origin.x += 2
            frame.size.width -= 4

            frame.origin.y += 2
            frame.size.height -= 4

            super.frame = frame
        }
    }

    override init(style: UITableViewCell.CellStyle, reuseIdentifier: String?) {
        super.init(style: style, reuseIdentifier: reuseIdentifier)
    }

    required init?(coder: NSCoder) {
        super.init(coder: coder)
    }

    /**
     Called when the cell is about to be reused.  Reset all of the text fields
     */
    override func prepareForReuse() {
        super.prepareForReuse()

        userLabel.text = ""
        dateLabel.text = ""
        nameLabel.text = ""
        typeLabel.text = ""
        descriptionLabel.text = ""
    }

    /**
     Show or hide the edit and delete buttons.  They're in the top right corner, so the date moves to the left of them.
     - parameters:
     - visible: whether the signed in user can edit the log
     */
    func setButtons(visible: Bool) {
        editButton.isHidden = !visible
        deleteButton.isHidden = !visible
        editButton.accessibilityIdentifier = "EditButton"
        deleteButton.accessibilityIdentifier = "DeleteButton"

        dateTrailing.constant = visible ? 58 : 0
        extraUserWidth.constant = visible ? 90 : 120
    }

    /**
     Set the style of the cell with a background color determined by the log feel
     - parameters:
     - feel: an integer representing how someone felt during their exercise
     */
    func setStyle(withFeel feel: Int) {
        self.layer.borderWidth = 2
        self.layer.borderColor = UIColor(0xAAAAAA).cgColor
        self.layer.cornerRadius = 1
        self.backgroundColor = UIColor(Constants.getFeelColor(feel - 1))
        self.descriptionLabel.backgroundColor = UIColor(Constants.getFeelColor(feel - 1))
    }

    /**
     Executed when the user clicks on the edit log button
     - parameters:
     - sender: the cell that contains the edit button
     */
    @objc func editLog(sender: LogTableViewCell) {
        os_log("Pressed Edit", log: logTag, type: .debug)

        if let i = self.index, let logToEdit = self.log {
            self.mainViewController?.editExistingLog(at: i, log: logToEdit)
        } else {
            os_log("Failed to Edit Log: Invalid Index", log: self.logTag, type: .error)
        }
    }

    /**
     Executed when the user clicks on the delete log button
     - parameters:
     - sender: the button pressed (deleteButton)
     */
    @objc func deleteLog(sender: UIButton) {
        os_log("Pressed Delete", log: logTag, type: .debug)

        // Build the popup dialog to be displayed
        let title = "Delete Log"
        let message = "Are you sure you would like to permanently delete this log?"

        // Actions to do when cancelling the delete log operation
        let cancelButton = CancelButton(title: "Cancel") {
            os_log("Cancelled Deleting Log.", log: self.logTag, type: .debug)
        }

        // Actions to do when deleting a log
        let deleteButton = DefaultButton(title: "Delete") {
            os_log("Confirm Deleting Log: %@", log: self.logTag, type: .debug, self.log?.description ?? "")

            if let log_id: Int = self.log?.log_id {

                // Call the api to delete the log
                APIClient.logDeleteRequest(withLogID: log_id, fromController: self.iq.parentContainerViewController()) {
                    (result) -> Void in

                    // The result of the API call is a boolean of whether or not the delete operation succeeded
                    if result {
                        if let i = self.index {
                            self.mainViewController?.removeDeletedLog(at: i)
                            os_log("Successfully Deleted Log: ", log: self.logTag, type: .error)
                        } else {
                            os_log("Failed to Delete Log: Invalid Index", log: self.logTag, type: .error)
                        }
                    } else {
                        os_log("Failed to Delete Log: API Call Failed", log: self.logTag, type: .error)
                    }
                }
            }
        }

        // Display the delete log popup which gives a final warning before deleting your log
        let popup = PopupDialog(title: title, message: message)
        popup.addButtons([cancelButton, deleteButton])

        mainViewController?.present(popup, animated: true, completion: nil)
    }
}
