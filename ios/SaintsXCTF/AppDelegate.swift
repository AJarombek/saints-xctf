//
//  AppDelegate.swift
//  SaintsXCTF
//
//  Created by Andy Jarombek on 3/28/17.
//  Copyright © 2017 Andy Jarombek. All rights reserved.
//

import UIKit
import IQKeyboardManagerSwift
import IQKeyboardToolbarManager

/**
 The app delegate executes when the application launches.  This class provides lifecycle hooks
 for the application.
 - Important:
 ## Extends the following class:
 - UIResponder: Provides event response abilities
 
 ## Implements the following protocols:
 - UIApplicationDelegate: Contains methods that respond to important application lifecycle events
 */
@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    /**
     Executed when the application launch process is almost done and the app is almost ready to run.
     - parameters:
     - application: An object representing the iOS app
     - launchOptions: Indicates the reason why the app was launched
     - returns: always true
     */
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        IQKeyboardManager.shared.isEnabled = true
        IQKeyboardToolbarManager.shared.isEnabled = true
        
        // Set the color of the status bar for the app
        UINavigationBar.appearance().clipsToBounds = true
        
        let navigationBarAppearance = UINavigationBar.appearance()
        navigationBarAppearance.titleTextAttributes = [NSAttributedString.Key.foregroundColor:UIColor(0xFFFFFF)]
        
        // Override point for customization after application launch.
        return true
    }
}

/**
 Class which holds the window of the app.  The window is created from the main storyboard.
 */
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?
}
