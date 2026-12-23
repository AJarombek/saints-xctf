//
//  SignUpViewController.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 7/3/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import UIKit
import Foundation
import os.log

/**
 Class controlling logic for the view displaying a sign up form.
 - Important:
 ## Extends the following class:
 - UIViewController: provides behavior shared between all classes that manage a view
 */
class SignUpViewController: UIViewController {
    
    let logTag = OSLog(subsystem: "SaintsXCTF.App.SignUpViewController", category: "SignUpViewController")
    
    
    @IBOutlet var signUpView: UIView!
    @IBOutlet var username: UITextField!
    @IBOutlet var activationCode: UITextField!
    @IBOutlet var confirmPassword: UITextField!
    @IBOutlet var password: UITextField!
    @IBOutlet var lastName: UITextField!
    @IBOutlet var email: UITextField!
    @IBOutlet var firstName: UITextField!
    @IBOutlet var eulaSwitch: UISwitch!
    @IBOutlet var eulaTextView: UITextView!
    @IBOutlet var signUpError: UITextView!
    @IBOutlet var submitButton: UIButton!
    @IBOutlet var cancelButton: UIButton!
    
    var eulaAccepted: Bool = false
    
    /**
     Invoked when the SignUpViewController loads
     */
    override func viewDidLoad() {
        super.viewDidLoad()
        
        // Give the textfields the standard app style
        username.standardStyle()
        activationCode.standardStyle()
        confirmPassword.standardStyle()
        password.standardStyle()
        lastName.standardStyle()
        email.standardStyle()
        firstName.standardStyle()
        
        // iOS offers a strong password in these fields, which UI tests can't type over
        if NetworkEnvironment().environment == .localUITestStub {
            password.textContentType = .oneTimeCode
            confirmPassword.textContentType = .oneTimeCode
        }
        
        submitButton.setTitleColor(UIColor(0x990000), for: .normal)
        cancelButton.setTitleColor(UIColor(0xAAAAAA), for: .normal)
        
        // Fix for text view containing unnecessary padding
        eulaTextView.textContainer.lineFragmentPadding = 0
        eulaTextView.textContainerInset = UIEdgeInsets.zero
        
        // Turn the EULA agreement switch off by default, make it SaintsXCTF scarlett, and define
        // a function that is invoked when the switch is flipped.
        eulaSwitch.setOn(false, animated: false)
        eulaSwitch.addTarget(self, action: #selector(switchChanged), for: UIControl.Event.valueChanged)
        eulaSwitch.onTintColor = UIColor(0x990000)
        
        // The EULA needs to provide a link to the license agreement.  The EULA is hosted on termsfeed.com.
        let eulaText: String = eulaTextView.text ?? ""
        let eulaLinkRegex: String = "SaintsXCTF EULA"
        let matches: StringMatches = Utils.matchesInfo(for: eulaLinkRegex, in: eulaText)
        
        let eulaAttributedText = NSMutableAttributedString(string: eulaText, attributes: [:])
        let start = matches.startIndices[0]
        let length = matches.stringLengths[0]
        eulaAttributedText.addAttribute(NSAttributedString.Key.link,
                                value: "https://termsfeed.com/eula/ef5f58cef41e72df54c0b73d8ee8be15",
                                range: NSRange(location: start, length: length))

        // Set the color of the URL to SaintsXCTF scarlett
        let eulaLinkAttributes: [NSAttributedString.Key: Any] = [
            NSAttributedString.Key.foregroundColor: UIColor(0x990000),
            NSAttributedString.Key.underlineColor: UIColor(0x990000),
            NSAttributedString.Key.underlineStyle: NSUnderlineStyle.single.rawValue
        ]

        eulaTextView.linkTextAttributes = eulaLinkAttributes
        eulaTextView.attributedText = eulaAttributedText
    }
    
    /**
     Attempt to sign up the user to use the app and website
     - parameters:
     - sender: the button that invoked this function
     */
    @IBAction func signUpUser(_ sender: UIButton) {
        
        // Make sure all of the form entries are populated
        if let usernameString = username.text?.trimmingCharacters(in: .whitespaces),
            let firstNameString = firstName.text?.trimmingCharacters(in: .whitespaces),
            let lastNameString = lastName.text?.trimmingCharacters(in: .whitespaces),
            let emailString = email.text?.trimmingCharacters(in: .whitespaces),
            let passwordString = password.text?.trimmingCharacters(in: .whitespaces),
            let confirmPasswordString = confirmPassword.text?.trimmingCharacters(in: .whitespaces),
            let activationCodeString = activationCode.text?.trimmingCharacters(in: .whitespaces) {
            
            // The Regular Expressions for Validation
            let regexUsername = "^[a-zA-Z0-9]+$"
            let regexEmail = "^(([a-zA-Z0-9_.-])+@([a-zA-Z0-9_.-])+\\.([a-zA-Z])+([a-zA-Z])+)?$"
            let regexName = "^[a-zA-Z\\-']+$"
            
            // Username Validation
            if (!usernameString.isEmpty &&
                usernameString.range(of: regexUsername, options: .regularExpression) != nil) {
                
                username.changeStyle(.valid)
            } else {
                username.changeStyle(.error)
                signUpError.text = "Invalid Username Entered"
                return
            }
            
            // First Name Validation
            if (!firstNameString.isEmpty &&
                firstNameString.range(of: regexName, options: .regularExpression) != nil) {
                
                firstName.changeStyle(.valid)
            } else {
                firstName.changeStyle(.error)
                signUpError.text = "Invalid First Name Entered"
                return
            }
            
            // Last Name Validation
            if (!lastNameString.isEmpty &&
                lastNameString.range(of: regexName, options: .regularExpression) != nil) {
                
                lastName.changeStyle(.valid)
            } else {
                lastName.changeStyle(.error)
                signUpError.text = "Invalid Last Name Entered"
                return
            }
            
            // Email Validation
            if (!emailString.isEmpty &&
                emailString.range(of: regexEmail, options: .regularExpression) != nil) {
                
                email.changeStyle(.valid)
            } else {
                email.changeStyle(.error)
                signUpError.text = "Invalid Email Entered"
                return
            }
            
            // Password Validation
            if (passwordString.count >= 8) {
                
                password.changeStyle(.valid)
            } else {
                password.changeStyle(.error)
                signUpError.text = "Invalid Password (Must Contain 8 or More Characters)"
                return
            }
            
            // Confirm Password Validation
            if (confirmPasswordString.count >= 8 && passwordString == confirmPasswordString) {
                
                confirmPassword.changeStyle(.valid)
            } else {
                confirmPassword.changeStyle(.error)
                signUpError.text = "Confirm Password Must Match Password"
                return
            }
            
            // Activation Code Validation
            if (!activationCodeString.isEmpty) {
                
                activationCode.changeStyle(.valid)
            } else {
                activationCode.changeStyle(.error)
                signUpError.text = "Activation Code Must Be Entered"
                return
            }
            
            // EULA agreement Validation
            if (!eulaAccepted) {
                signUpError.text = "EULA Must Be Accepted"
                return
            }
            
            // The API checks the activation code, and that the username and email aren't taken
            let newUser = User()
            newUser.username = usernameString
            newUser.first = firstNameString
            newUser.last = lastNameString
            newUser.email = emailString
            newUser.password = passwordString
            newUser.activation_code = activationCodeString
            
            self.addUser(newUser, usernameString)
            
        } else {
            signUpError.text = "Must Fill In All Forms Inputs"
            return
        }
    }
    
    /**
     Add a user to the database through the API and store locally on success
     - parameters:
     - user: data about the user to be added
     - username: the username of the user to be added
     */
    func addUser(_ user: User, _ username: String) {
        var apiError: String?
        
        APIClient.userPostRequest(withUser: user, fromController: self, onError: { apiError = $0 }) {
            (user) -> Void in
            
            // Check that the added user exists and the username is as expected
            if let newUser: User = user, user?.username == username {
                os_log("User Successfully Created", log: self.logTag, type: .debug)
                os_log("%@", log: self.logTag, type: .debug, newUser.description)
                
                // Redirect to the signed up page
                let storyBoard: UIStoryboard = UIStoryboard(name: "Main", bundle: nil)
                let signedUpViewController = storyBoard.instantiateViewController(
                    withIdentifier: "signedUpViewController"
                ) as! SignedUpViewController
                
                signedUpViewController.user = newUser
                self.present(signedUpViewController, animated: true, completion: nil)
                
            } else {
                os_log("User Creation Failed", log: self.logTag, type: .error)
                self.signUpError.text = apiError ?? "Internal Error.  Try Again."
                return
            }
        }
    }
    
    /**
     Function called when the UISwitch is changed.  If it is turned on, a user accepted the EULA anc is
     permitted to sign up for the app.
     - parameters:
     - mySwitch: the UISwitch with an altered state (eulaSwitch)
     */
    @objc func switchChanged(mySwitch: UISwitch) {
        eulaAccepted = mySwitch.isOn
    }
}
