# saints-xctf

![Maintained Label](https://img.shields.io/badge/Maintained-Yes-brightgreen?style=for-the-badge)

### Overview

Monorepo for [saintsxctf.com](https://www.saintsxctf.com/) and its iOS app. Each directory was its own repository until
December 2026; their full commit histories were carried over, and their tags are prefixed with the directory name
(for example `web/v2.0.9`).

| Directory | Description | Former Repository |
| --- | --- | --- |
| [`web`](web) | React.js front-end for the website | [saints-xctf-web](https://github.com/AJarombek/saints-xctf-web) |
| [`api`](api) | Flask REST API used by the website and iOS app | [saints-xctf-api](https://github.com/AJarombek/saints-xctf-api) |
| [`auth`](auth) | AWS Lambda functions for authentication (`auth.saintsxctf.com`) | [saints-xctf-auth](https://github.com/AJarombek/saints-xctf-auth) |
| [`functions`](functions) | AWS Lambda functions for email and pictures (`fn.saintsxctf.com`) | [saints-xctf-functions](https://github.com/AJarombek/saints-xctf-functions) |
| [`infrastructure`](infrastructure) | Terraform and tests for the AWS infrastructure | [saints-xctf-infrastructure](https://github.com/AJarombek/saints-xctf-infrastructure) |
| [`ios`](ios) | Swift iOS app | [saints-xctf-ios](https://github.com/AJarombek/saints-xctf-ios) |
| [`smoke`](smoke) | Read-only checks of the deployed website and API | |

The database schema lives in the private `saints-xctf-database` repository.

### CI/CD

All GitHub Actions workflows are in [`.github/workflows`](.github/workflows), prefixed with the directory they belong
to. Push and pull request workflows only run when files in their directory change.

The smoke tests check the live website and API every day. Start the Smoke Tests workflow by hand after a deploy, or run
them locally with `node --test` in the [`smoke`](smoke) directory.

The API Soak Test workflow gives the API half an hour of traffic every week, in containers on the GitHub runner. See
[`api/soak`](api/soak).
