# saints-xctf-ios

### Overview

An iOS app that goes along with my website `saintsxctf.com`.  All development is done in Swift.  
The backend calls a REST API written in Python.

You can follow development of the website here: [SaintsXCTF Website GitHub](../web).

You can follow development of the API here: [SaintsXCTF API GitHub](../api).

### Files

| Filename                 | Description                                                   |
|--------------------------|---------------------------------------------------------------|
| `SaintsXCTF.xcodeproj`   | Configuration for the XCode project.                          |
| `SaintsXCTF.xcworkspace` | Configuration for the XCode workspace.                        |
| `SaintsXCTF`             | Contains code for the main SaintsXCTF application.            |
| `SaintsXCTFTests`        | Contains unit tests for the SaintsXCTF application.           |
| `SaintsXCTFUITests`      | Contains UI e2e tests for the SaintsXCTF application.         |
| `ci_scripts`             | Script that Xcode Cloud runs before it builds the app.        |
| `Podfile`                | Cocoapods dependencies for the application.  Written in Ruby. |
| `pod.sh`                 | Important shell commands for working with Cocoapods.          |

### Tests

All pages are written with SwiftUI.  UI tests whose names end with `StubTests` don't need a network, because they start
servers that stand in for the API.  Tests of several simulators can run at the same time if every simulator gets its own
ports:

```bash
TEST_RUNNER_STUB_PORT=9090 xcodebuild test-without-building ...
```

### Release a Version

Xcode Cloud builds the app for a tag that starts with `ios/v`, signs it and sends it to TestFlight.

1. Change `MARKETING_VERSION` of the app in Xcode, and add the version to the list below.
2. Merge the change, then push a tag:

   ```bash
   git tag ios/v2.3.0 origin/main
   git push origin ios/v2.3.0
   ```

3. Try the build in TestFlight, then submit it for review in App Store Connect.

The Xcode Cloud workflow is configured in App Store Connect.  It sets the build number by itself.

### Releases

**v2.2.0 - Dark Mode**

> Release Date: Apr 14, 2024

Dark mode for all screens in the app.  Dark mode enablement is based on the iOS system setting.

**v2.1.2 - Monthly Calendar Daylight Savings Fix**

> Release Date: Nov 26, 2022

Fixes an issue where the monthly calendar displays logs offest by one day during daylight savings.

**v2.1.1 - iOS 15 Update**

> Release Date: Dec 30, 2021

The update makes the app support iOS 15, removes the cancel button from the edit log page, fixes the time on the edit log page.

**v2.1.0 - New Create & Edit Log Pages**

> Release Date: Dec 29, 2021

This update has newly designed create and edit log pages.  These pages are written using SwiftUI, replacing the old Storyboard/UIKit pages.  
Also included in this release is a bug fix for the monthly calendar skipping months while navigating.

**v2.0.1 - Calendar & Monthly Chart Fixes**

> Release Date: Jun 21, 2021

This update fixes an issue with the monthly calendar and weekly chart.  Days were offset by one in both views, due in part to differences 
in the new API.

**v2.0.0 - Version 2 Release**

> Release Date: Jun 1, 2021

This version of the iOS app aligns with the second version of the web application and API.  While no new features were added to the iOS app,
 aligning it with the new web application and API enables quick updates going forward.

**v1.1 - Safety Release**

> Release Date: Mar 5, 2019

The second major release for the SaintsXCTF iOS app.  Besides for bug fixes, this release introduced a EULA which is
presented to users as they sign up.  Another major feature was the report functionality, allowing users to contact the
site administrator about application problems / questionable user content.  Both of these features were added to conform
to Apple guidelines.

**v1.0 - Official Release**

> Release Date: Oct 19, 2017

This was the first public release of the iOS app.