# Security Policy

## Supported versions

Only the latest version on the `main` branch (and the published GitHub Pages site) receives security fixes.

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report it privately instead by email to [callmebader20122012@gmail.com](mailto:callmebader20122012@gmail.com), with "Pocket Tasks security" in the subject. Include steps to reproduce and the impact you expect. We aim to reply within a week.

## Scope

Pocket Tasks has no server and no accounts. Tasks are stored only in your own browser's `localStorage` and are never sent anywhere. The production build sets a strict Content Security Policy that blocks requests to any other site. Issues such as cross-site scripting through task titles or backup files, or anything that lets data leave the device, are in scope.
