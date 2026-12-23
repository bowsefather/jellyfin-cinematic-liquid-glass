# Author attribution policy

The `Author policy` workflow rejects commits on pull requests to `main` when
the author or committer name/email, or a `Co-authored-by` trailer, contains
`Claude` or `Anthropic`.

For this check to be enforceable, configure an active ruleset for
`refs/heads/main` that requires pull requests and the `Author policy / verify`
status check, with no bypass actors. Without those settings, direct pushes or
merges that skip the check can still add blocked attribution.
