# Security policy

web-honeypot is built to be poked at by hostile traffic, so bugs in it matter.

## What counts as a vulnerability

- Anything a request to the trap can do beyond getting a static fake response (code execution, reading stored data, writing outside the database).
- A way to make the dashboard run script or HTML that came from a bot (stored XSS).
- Anything that makes a full IP address, a password or an unredacted secret end up in the database or on the dashboard.
- A way to fill the database faster than the documented rate limits.

## How to report

Please use GitHub's private vulnerability reporting: open the **Security** tab of this repository and click **Report a vulnerability**. Do not open a public issue for security problems.

You can expect a first answer within a few days.
