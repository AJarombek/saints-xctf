### Overview

AWS Lambda function for sending me an email with a user's report/feedback.

### Commands

**Local Execution**

```bash
# Install dependencies from the functions directory.
nvm use v24
npm ci --prefix ..

# Send an email locally.  Only packages made by build.sh have the styles applied.
node sendEmailNode Andrew Jarombek "Test Report"
```

### Files

| Filename               | Description                                                                                  |
|------------------------|----------------------------------------------------------------------------------------------|
| `email.css`            | Stylesheet for the report email.                                                             |
| `email.html`           | HTML document for the report email.                                                          |
| `email.js`             | JavaScript code which sends the email.                                                       |
| `sendEmailAWS.js`      | JavaScript code which invokes `email.js`.  This script is meant for execution on AWS Lambda. |
| `sendEmailNode.js`     | JavaScript code which invokes `email.js`.  This script is meant for execution locally.       |