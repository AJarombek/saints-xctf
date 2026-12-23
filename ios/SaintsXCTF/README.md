### Overview

Code for the main SaintsXCTF iOS application.  All pages are written with SwiftUI.

The files are all in this directory.  Xcode shows them in groups, which are described below.

### App start

| Filename               | Description                                                                              |
|------------------------|------------------------------------------------------------------------------------------|
| `SaintsXCTFApp.swift`  | Start of the app.  Shows the tabs to users who are signed in, and `SignInView` to others. |
| `MainView.swift`       | The tabs of the app.                                                                     |
| `SignInView.swift`     | Page to sign in.                                                                         |
| `SignUpView.swift`     | Page to sign up.  `SignUpForm` checks the values.                                        |
| `SignOutView.swift`    | Page to sign out.                                                                        |
| `SignedInUser.swift`   | The signed in user, who is saved in the filesystem.  Changing it updates the pages.      |
| `UserJWT.swift`        | The token of the signed in user, which is saved in the keychain.                         |

If the API says that a token is expired, `APIRequest` removes the user, and the app shows the sign in page again.

### Groups

| Group           | Description                                                                                       |
|-----------------|---------------------------------------------------------------------------------------------------|
| `APIClient`     | Requests to the API (`APIClient`), and to the services for tokens, emails, uploads and pictures.   |
| `App/Main`      | The log feed, which is used for the home page, users and groups.                                  |
| `App/Comment`   | The comments on a log.                                                                            |
| `App/Log`       | Pages to create and edit a log.                                                                   |
| `App/Profile`   | Profiles, the monthly calendar, the weekly graph, and pages to edit a profile or report a problem. |
| `App/Group`     | The groups with their members and leaderboards.                                                   |
| `App/Components`| Views and helpers that several pages use.                                                         |

### Good to know

- The model classes `Group` and `Log` have the names of the API.  Write `SwiftUI.Group` for the view.
- The API has dates without a time zone.  Use `Dates` to read, write and show them, because it handles them all as UTC.
- Use `pageTitle` for the title of a page, so the red bar looks the same everywhere.
- `Env.swift` decides which servers the app uses.  Tests start the app with a launch argument to change it.
