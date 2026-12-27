# Contributing to Unslip

Great that you want to help. Please write issues, pull requests, commits and branch names in English. The app itself and the comments in the code are in German.

## Where to go

- **Question or loose idea:** [Discussions](https://github.com/trashures/unslip/discussions)
- **Bug or concrete suggestion:** [Issue](https://github.com/trashures/unslip/issues/new/choose), please check for an existing one first
- **Security vulnerability:** never in public, see [SECURITY.md](SECURITY.md)

Please never put health data, access codes or names in issues, screenshots, tests or pull requests, not even your own.

## Personal data

`npm ci` sets up a check that looks for access codes, email addresses, phone numbers and secret files before every commit and push. CI runs the same check again. People in tests are called "Test" or are made up.

It only recognises real names with your own list on your device, one name per line in `~/.config/datenschutz/namen.txt`. That list never belongs in the repository. If the check fails, never bypass it with `--no-verify`.

## Running it locally

You need Node 22 or later, CI uses 26. You do not need a Cloudflare account.

```bash
npm ci
npm run lokal      # http://localhost:8787, access code TESTTESTTEST
npm test
```

The local version (`wrangler.lokal.jsonc`) has its own empty database and no AI, so AI features report an error there. To start over, delete the `.wrangler` folder. Unslip has no open registration yet.

## Pull requests

1. For larger changes, open an issue or a discussion first so nobody works for nothing.
2. Fork, separate branch, one thing per pull request.
3. New behaviour gets a test, `npm test` passes.
4. The title is a [Conventional Commit](https://www.conventionalcommits.org/en/v1.0.0/) in English, for example `fix: count the first day of a streak`. Version and changelog are generated from it.
5. The checks `checks` and `security` must pass. Pull requests are squash merged.

What we care about:

- The app stays without a build step. New packages only for a good reason.
- Decisions with a lasting effect are recorded as ADRs in [`docs/adr`](docs/adr/README.md).
- Exercises, restrictions and warning signs come from fixed rules with a source, never from AI.
- Tables and stored entries only grow, old entries must stay readable.
- Unslip does not give medical advice. Health claims need a good source in the pull request.

## Licence of your contributions

Unslip is licensed under the [AGPL-3.0](LICENSE). Your contribution is under the same licence.

So that Unslip can also be offered in app stores or with paid features, you additionally grant the operator (@Ravio1i) a non-exclusive, royalty-free, irrevocable, worldwide, perpetual, transferable and sublicensable right to use, modify, distribute and make publicly available your contribution in all known types of use, and to offer it under any licences, including commercial and proprietary ones. You keep your rights to your contribution and may use it elsewhere.

You confirm that the contribution is your own work, that neither your employer nor anyone else holds rights to it, and that you name any third-party code and its licence in the pull request. Before we merge your first contribution, we ask you to confirm this with a comment in the pull request: "I agree to the contribution terms in CONTRIBUTING.md."

The [Code of Conduct](CODE_OF_CONDUCT.md) applies.
