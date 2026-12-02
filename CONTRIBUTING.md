# Contributing to Ghost UI

File bugs with a minimal reproduction, expected and actual results, and browser and package versions. For features, describe the user task and alternatives tried. Use the private route in [SECURITY.md](SECURITY.md) for vulnerabilities.

1. If you have write access, create a branch from `main` in the organization repository. Otherwise, fork the repository on GitHub and create a branch in your fork. Run `./setup.sh` and `npm run dev`.
2. Change the canonical component in `src/components/ui/`. Put application state in the example. Update its docs and working demo in `apps/web/`.
3. Run `npm run docs:examples -- --write` after changing example source. Review the download and regenerate the search index with `npm run web:search-index` after changing docs.
4. Run `npm run verify`. For an interaction change, check keyboard operation and the affected responsive and theme states. For a registry change, install the item into a separate initialized shadcn project.
5. Push the branch and open a pull request into `collectivecreation/ghost-ui:main`. Describe the result and the checks you ran. Use a draft pull request while the work is in progress.

Follow the [Code of Conduct](CODE_OF_CONDUCT.md). See the [maintainer guide](MAINTAINING.md) for how a PR is reviewed, merged, and released.

For skill packaging changes, run `npx skills@latest add "$PWD" --list` from the repository root on a case-insensitive filesystem. Expect `component-design` and `technical-writing` with no skipped-file warnings. Reserve filenames that match `SKILL.md` regardless of case for installable skills and their downloadable copies.
