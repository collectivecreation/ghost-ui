# Contributing to Ghost UI

## Where to start

- [Report a bug or propose a feature](https://github.com/collectivecreation/ghost-ui/issues/new/choose). For bugs, include a minimal reproduction, expected and actual behavior, and browser and package versions. For features, describe the user task and the alternatives you tried.
- [Ask a usage question](https://github.com/collectivecreation/ghost-ui/discussions).
- [Report a vulnerability privately](SECURITY.md) or [report a conduct concern](CODE_OF_CONDUCT.md#report-a-concern).

## Submit a change

1. If you have write access, create a branch from `main` in the organization repository. Otherwise, fork the repository on GitHub and create a branch in your fork. Run `./setup.sh` and `npm run dev`.
2. Change the canonical component in `src/components/ui/`. Put application state in the example. Update its docs and working demo in `apps/web/`.
3. Run `npm run docs:examples -- --write` after changing example source. Review the download and regenerate the search index with `npm run web:search-index` after changing docs.
4. Run `npm run verify`. For an interaction change, check keyboard operation and the affected responsive and theme states. For a registry change, install the item into a separate initialized shadcn project.
5. Push the branch and open a pull request into `collectivecreation/ghost-ui:main`. Describe the result and the checks you ran. Use a draft pull request while the work is in progress.

Follow the [Code of Conduct](CODE_OF_CONDUCT.md). See the [maintainer guide](MAINTAINING.md) for how a PR is reviewed, merged, and released.

For skill packaging changes, run `npx skills@latest add "$PWD" --list` from the repository root on a case-insensitive filesystem. Expect `ghost-ui`, `component-design`, and `technical-writing` with no skipped-file warnings. Reserve filenames that match `SKILL.md` regardless of case for installable skills and their downloadable copies.


For a user-visible change, add an entry to [the changelog data](apps/web/src/docs/changelog-data.ts). Add it to the newest date group or create one, describe what changed for the user, and list the pages that should show it in their Changelog section. Each listed page gets the same entry in its HTML and copied Markdown. Website-wide entries can leave the page list empty.
