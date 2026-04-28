# hr-cli

CLI for HR systems. Currently supports **Greeting HR** (`app.greetinghr.com`); structured to grow with additional providers as subcommands under the same `hr` binary.

## Install

```sh
# Homebrew
brew install zigbang-smarthome/tap/hr-cli

# npm
npm install -g @zigbang-smarthome/hr-cli

# Direct
curl -fsSL https://github.com/zigbang-smarthome/hr-cli/releases/latest/download/install.sh | sh
```

## Auth (Greeting HR)

Email + password login. Server returns a 30-day JWT, stored at `~/.config/greeting/credentials.json` (mode 0600). **Password is never persisted** — only the token returned by `POST /authn/login/password`.

```sh
hr greeting auth login                                              # interactive prompt
hr greeting auth login --email yg@zigbang.com --workspace-id 1724
hr greeting auth status
hr greeting auth logout
```

Non-interactive (CI):

```sh
HR_GREETING_EMAIL=... HR_GREETING_PASSWORD=... hr greeting auth login --workspace-id 1724
```

2FA-enabled accounts cannot use programmatic login at present.

## Commands

```
hr
└── greeting                                                       Greeting HR (app.greetinghr.com)
    ├── auth
    │   ├── login                                                  POST /authn/login/password (MD5'd password)
    │   ├── logout                                                 remove ~/.config/greeting/credentials.json
    │   └── status                                                 show stored credentials state
    ├── opening
    │   ├── list [--status ALL|OPEN|CLOSED] [--page-size]
    │   ├── show <id>                                              opening abstract-info
    │   └── processes <id>                                         hiring stages (지원 접수 / 코딩테스트 / ...)
    └── applicant
        ├── list [--opening] [--since YYYY-MM-DD] [--status] [--process-id]
        │                                                          also populates the local opening-cache
        ├── show <id> [--opening <id>] [--minimal]                 detail + tags + memos + evals + meetings + docs (JSON)
        ├── view <id> [--opening <id>]                             open in default browser
        ├── documents <id> [--opening <id>] [--download <dir>]     list / download resume PDFs
        ├── notes <id> [--opening <id>]                            internal notes (memos)
        └── evaluations <id> [--opening <id>]                      per-process scores / comments
```

`--opening` is **always optional** for applicant subcommands. When omitted, the CLI looks up the opening from a local cache at `~/.config/greeting/cache.json` (populated by `applicant list`). Cache miss falls back to scanning openings — first one that returns a 200 wins.

### Common flows

```sh
# 1. Pull today's applicants (also caches them — subsequent commands won't need --opening)
hr greeting applicant list --since 2026-04-28

# 2. Drill into one applicant — no --opening needed
hr greeting applicant show 7469555
hr greeting applicant view 7469555
hr greeting applicant documents 7469555 --download ./resumes
hr greeting applicant notes 7469555
```

## Notes

- API base: `https://api.greetinghr.com`
- Auth header: `Authorization: <token>` (no `Bearer ` prefix)
- Required headers per request: `X-Greeting-Workspace-Id`, `X-Greeting-Opening-Id` (when scoped to opening)
- Endpoints reverse-engineered from the SPA; not officially supported by Greeting HR
