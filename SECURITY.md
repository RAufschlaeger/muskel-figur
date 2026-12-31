# Report a vulnerability

Please **not** as a public issue. Open **Security, Advisories, Report a vulnerability** in this repository. Only the maintainer of the project sees the report.

Helpful are: version of the app, what happens, and how to reproduce it. Please no real tokens, addresses or health data.

This is a private project in spare time. There are no fixed response times. Only the latest version gets fixes.

## What is protected

- Access keys are on the phone, encrypted with the Android Keystore, and only go to the address you enter.
- Without https the app only talks to addresses in your own network.
- Android only installs updates that are signed with the same key. That goes for the watch too.
- Messages between phone and watch only arrive through Google Play services, and only from the app with the same key.
