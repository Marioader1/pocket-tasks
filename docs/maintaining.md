# Maintaining Pocket Tasks

Notes for the repository owner. Contributors don't need any of this.

## Repository settings

Some settings live on GitHub, not in files, so they are recorded here as
[GitHub CLI](https://cli.github.com/) commands. Run them from any terminal
(PowerShell, Command Prompt, macOS or Linux) after `gh auth login`. They are
safe to run again at any time.

```sh
gh repo edit Marioader1/pocket-tasks --description "A small, dependable to-do app. Works offline, no account, and your tasks never leave your device." --homepage "https://marioader1.github.io/pocket-tasks/" --add-topic todo,todo-app,pwa,offline-first,local-first,typescript --delete-branch-on-merge
gh api -X PUT repos/Marioader1/pocket-tasks/private-vulnerability-reporting
gh api -X PUT repos/Marioader1/pocket-tasks/vulnerability-alerts
gh api -X PUT repos/Marioader1/pocket-tasks/automated-security-fixes
```

What each line does:

1. Sets the description, website link and topics shown on the repository page and in GitHub search, and deletes merged pull request branches automatically.
2. Turns on **private vulnerability reporting**, which adds a **Report a vulnerability** button on the Security tab. If you turn it on, you can mention the button in [SECURITY.md](../SECURITY.md) alongside the email address.
3. Turns on **Dependabot alerts** for known vulnerabilities in dependencies.
4. Turns on **Dependabot security updates**, which open pull requests that fix those vulnerabilities.

Check the result:

```sh
gh api repos/Marioader1/pocket-tasks/private-vulnerability-reporting
gh repo view Marioader1/pocket-tasks
```

## GitHub Pages

**Settings → Pages → Source** must be **GitHub Actions**. The deploy workflow publishes every push to `main`.

## Releasing

See [Releasing](../CONTRIBUTING.md#releasing). Releases are created automatically once CI passes.
