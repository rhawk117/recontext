# Security policy

Report a vulnerability through GitHub's private vulnerability reporting on this repository (Security, then Report a vulnerability). Do not open a public issue for it.

Dependencies are audited on every pull request and weekly with osv-scanner, installs wait 14 days after a release, and workflows are audited with zizmor. To ignore an advisory, add an `[[IgnoredVulns]]` entry to `osv-scanner.toml` with its `id`, an `ignoreUntil` date and a `reason`.
