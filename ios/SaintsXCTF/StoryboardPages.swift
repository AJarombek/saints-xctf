//
//  StoryboardPages.swift
//  SaintsXCTF
//
//  Created by Andrew Jarombek on 12/23/26.
//  Copyright © 2026 Andy Jarombek. All rights reserved.
//

import SwiftUI

/**
 The SwiftUI pages that the storyboard shows in the tab bar.  They're only needed until the tab bar uses SwiftUI too.
 */
class LogFeedPage: UIHostingController<LogFeedView> {

    required init?(coder: NSCoder) {
        super.init(coder: coder, rootView: LogFeedView(.everybody))
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationController?.navigationBar.backgroundColor = UIColor(0x990000, a: 0.9)
        tabBarController?.tabBar.tintColor = UIColor(0x990000)
    }
}

class ProfilePage: UIHostingController<ProfileView> {

    required init?(coder: NSCoder) {
        super.init(coder: coder, rootView: ProfileView())
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationController?.navigationBar.backgroundColor = UIColor(0x990000, a: 0.9)
    }
}

class GroupListPage: UIHostingController<GroupListView> {

    required init?(coder: NSCoder) {
        super.init(coder: coder, rootView: GroupListView())
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationController?.navigationBar.backgroundColor = UIColor(0x990000, a: 0.9)
    }
}
