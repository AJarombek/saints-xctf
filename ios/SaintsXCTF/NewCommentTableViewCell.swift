//
//  NewCommentTableViewCell.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 8/31/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import UIKit
import os.log
import PopupDialog

/**
 Class representing a cell in the comments table view.  Provides an input text field to create a new comment
 on the exercise log.
 - Important:
 ## Extends the following class:
 - UITableViewCell: provides methods for managing a table view cell
 */
class NewCommentTableViewCell: UITableViewCell {
    
    let logTag = OSLog(subsystem: "SaintsXCTF.App.NewCommentTableViewCell", category: "NewCommentTableViewCell")
    
    @IBOutlet weak var commentField: UITextField!
    var log: Log?
    var commentVC: CommentViewController?
    
    /**
     Function runs when the return button is clicked.  Create the new comment object and write it
     to the API.
     - parameters:
     - sender: the button that triggers this function
     */
    @IBAction func commentPrimaryActionTriggered(_ sender: Any) {
        os_log("Adding Comment to %@", log: logTag, type: .debug, log?.description ?? "nil")
        
        let comment = Comment()
        
        // Make sure that the comment content exists and log is valid
        if let commentContent: String = commentField.text?.trimmingCharacters(in: .whitespaces),
            let commentLog: Log = log {
            
            if commentContent != "" {
                
                let user: User = SignedInUser.user
                
                // Build the new comment
                comment.content = commentContent
                comment.log_id = commentLog.log_id
                comment.username = user.username
                comment.first = user.first
                comment.last = user.last
                
                // Add a loading overlay to the log view on accept
                var overlay: UIView?
                overlay = LoadingView(frame: CGRect(
                    x: 0,
                    y: 0,
                    width: self.iq.parentContainerViewController()?.view.frame.width ?? 0,
                    height: self.iq.parentContainerViewController()?.view.frame.height ?? 0
                ))
                self.iq.parentContainerViewController()?.view.addSubview(overlay!)
                
                // Send a request to the API to create a new comment on this log
                APIClient.commentPostRequest(withComment: comment, fromController: self.iq.parentContainerViewController()) {
                    (addedcomment) -> Void in
                    
                    if let newcomment: Comment = addedcomment {
                        overlay?.removeFromSuperview()
                        os_log("New Comment Created: %@", log: self.logTag, type: .debug, newcomment.description)
                        
                        // Append the comment to the log, comments object, update the log in the view controller
                        // And reload the cells in the comment table view
                        self.log?.comments.insert(newcomment, at: 0)
                        self.commentVC?.comments?.insert(newcomment, at: 0)
                        self.commentVC?.log = self.log
                        self.commentVC?.commentTableView.reloadData()
                        
                        // Reset the comment text field
                        self.commentField.text = ""
                    } else {
                        let title = "Failed to Create a New Comment"
                        
                        let button = DefaultButton(title: "Try Again") {
                            overlay?.removeFromSuperview()
                        }
                        
                        let popup = PopupDialog(title: title, message: nil)
                        popup.addButton(button)
                        
                        self.iq.parentContainerViewController()?.present(popup, animated: true, completion: nil)
                    }
                }
                
            } else {
                os_log("Error: Empty Comment Supplied", log: logTag, type: .error)
            }
            
        } else {
            os_log("Error: Comment Content or Log are Invalid", log: logTag, type: .error)
        }
    }
    
}
