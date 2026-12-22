### Overview

AWS Lambda function for sending a forgot password code email to a user.

### Commands

**Local Execution**

```bash
# Install dependencies from the functions directory.
nvm use v24
npm ci --prefix ..

# Send an email locally.  Only packages made by build.sh have the styles applied.
node sendEmailNode andrew@jarombek.com abc123 andy Andrew Jarombek
```

### Files

| Filename               | Description                                                                                  |
|------------------------|----------------------------------------------------------------------------------------------|
| `email.css`            | Stylesheet for the forgot password email.                                                    |
| `email.html`           | HTML document for the forgot password email.                                                 |
| `email.js`             | JavaScript code which sends the email.                                                       |
| `sendEmailAWS.js`      | JavaScript code which invokes `email.js`.  This script is meant for execution on AWS Lambda. |
| `sendEmailNode.js`     | JavaScript code which invokes `email.js`.  This script is meant for execution locally.       |