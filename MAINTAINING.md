# Maintain Ghost UI

Use [GitHub issues](https://github.com/collectivecreation/ghost-ui/issues) for bugs and requests. Use [pull requests](https://github.com/collectivecreation/ghost-ui/pulls) to agree on what changes. The maintainer decides what to merge and when to release.

## From issue to merge

1. **Triage.** Confirm the problem and its effect on users. Record how to see it. Link duplicates to the first issue. Use [the private security route](SECURITY.md) for vulnerabilities.
2. **Define the result.** Write one observable result and the checks that will prove it. Keep component source, docs, and examples together when they change as one unit.
3. **Open a pull request.** Follow the [contribution guide](CONTRIBUTING.md). Use a draft if work is in progress. Include before and after evidence for UI changes. Include keyboard and mobile checks when the change affects them.
4. **Review and merge.** Check the actual diff, test results, and any breaking change. Wait for the GitHub Actions `verify` check. Ask for a fix if a check fails or the result differs from the request. The maintainer squash-merges after the review is complete.
5. **Learn from failures.** Record the cause and how the fix was verified in the issue or PR. If the failure can recur, add a focused regression test or update the contributor instructions. Link the change that prevents it.

## Protect the default branch

Apply the [main ruleset](.github/rulesets/main.json) in **Settings → Rules → Rulesets → New ruleset → Import a ruleset**. It applies to `main`, requires a pull request and the GitHub Actions `verify` check, resolves open review threads before merge, and blocks branch deletion and force pushes. It allows squash merges and has no bypass actors. Required approvals stay at zero while there is one maintainer. The maintainer still reviews the diff before merge.

GitHub Free supports this ruleset when the repository is public. Use GitHub Team if you need it enforced during private staging. Until it is active, use the pull request workflow for every change. Read the [GitHub ruleset guide](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository) for plan requirements.

Keep PR checks read-only. Treat code from a fork as untrusted. Run its build and tests without production secrets. Keep the Cloudflare and npm credentials for release jobs that run on reviewed code. See [GitHub Actions security guidance](https://docs.github.com/en/actions/reference/security/secure-use).

## Ship a website or registry update

1. Record the merged commit and confirm that CI passed for it. Check that Cloudflare uploads a Worker version from that commit.
2. Check that the version URL serves the version under review. If it redirects to production, fix preview access before using it as evidence.
3. Check the changed docs and demos on desktop and mobile as applicable. For registry changes, install an affected item into a clean shadcn project.
4. Record the active production version ID. Deploy the reviewed version in Cloudflare, then check the homepage and affected routes. If a release breaks the live site, [roll back to the earlier Worker version](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) and open a fix PR.

## Publish an npm release

1. Choose the version based on the public API change. Merge the version update and release notes by PR. Describe breaking changes and how users can migrate.
2. Pack `@ghost-ui/core` from the release commit. Check the package contents. Install the same tarball in clean projects with npm, pnpm, and Bun. Check types, styles, and the affected behavior.
3. After maintainer approval, publish that archive once to npm. All three package managers can use it. Tag the commit and publish GitHub release notes. Configure [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) for repeat releases after initial package setup.
4. If a published version has a defect, describe the problem in the release notes and publish a fix under a new version.

For the first public release, scan the exact Git history and downloads that will become public. Review the Actions logs and third-party asset notices. Confirm npm scope access and the private security contact. The maintainer approves GitHub visibility, the website deployment, and npm publication separately.
