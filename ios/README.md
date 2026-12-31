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

The **iOS Release** workflow (`.github/workflows/ios-release.yml`) releases the app from `main` to TestFlight.  It runs
the iOS checks, then pushes a tag such as `ios/v2.3.0-12` (the app's `MARKETING_VERSION` and the run's number).  Xcode
Cloud builds, signs and uploads the app for every tag that starts with `ios/v`, so only push one by hand to release.

1. Change `MARKETING_VERSION` of the app in Xcode, and add the version to the list below.  The App Store refuses a
   version it already has, so raise it after each release that reaches the App Store.
2. Merge the change, then run the workflow on `main`:

   ```bash
   gh workflow run ios-release.yml --ref main
   ```

   It waits for Xcode Cloud's result.  Apple then takes a few minutes to process the build for TestFlight.
3. Try the build in TestFlight, then submit it for review in App Store Connect.

Xcode Cloud sets the build number by itself.  Its workflow is configured in App Store Connect, under Xcode Cloud >
Manage Workflows, by an Admin or App Manager:

- Name: `Release`.  The iOS Release workflow only counts the results of a workflow with that name.
- Start conditions: only Tag Changes, with "Tags beginning with" `ios/v`.  With Branch Changes, every merge to `main`
  starts a build.
- Actions: only Archive - iOS, with the scheme `SaintsXCTF` and the deployment preparation "TestFlight and App Store".
- Post-actions: TestFlight Internal Testing, with the group of testers.

`ci_scripts/ci_post_clone.sh` runs after Xcode Cloud clones the repository.  It installs the CocoaPods packages.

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