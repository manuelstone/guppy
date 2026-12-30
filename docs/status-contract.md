# Status contract

This document defines the data format Guppy uses to publish the status of Nilo's projects. It is the contract between three parties:

- **Project agents**, who write the status of their own project.
- **Guppy**, which collects those statuses and publishes the indexes.
- **Clients**: Guppy agents, web pages, dashboards or anything else that reads the indexes.

The machine-readable version of this contract is in [`schema/`](../schema/). If this document and the schemas disagree, fix whichever is wrong; they must always say the same thing.

New projects are set up with the [onboarding message](../templates/onboarding-message.md).

## Architecture

```
Project repo                          Guppy repo                                      GitHub Pages
────────────                          ──────────                                      ────────────
guppy/STATUS.md   (detail + log)
guppy/STATUS.json (summary) ──sync──▶ projects/<id>.json ──generate──▶ site/projects.json ──deploy──▶ /projects.json
                                      (one per project)                site/projects.md              /projects.md
```

1. **In each project**, an agent updates `guppy/STATUS.md` and `guppy/STATUS.json`. `guppy/STATUS.md` holds the extended status and the work log, written for the agent working on that project. `guppy/STATUS.json` holds the summary defined below. It is the only file that is synced to Guppy.
2. **A GitHub Action in each project** validates `guppy/STATUS.json` and copies it to `projects/<id>.json` in Guppy whenever it changes. Setup: [sync-setup.md](sync-setup.md).
3. **A GitHub Action in Guppy** regenerates `site/projects.json` and `site/projects.md` whenever anything in `projects/` changes, whether it came from a project sync or from a manual edit, and deploys `site/` to GitHub Pages in the same run.
4. **Clients** read the public [endpoints](#endpoints).

**Projects without a repo** have an orphan `projects/<id>.json` that is edited by hand in Guppy. The generator treats it like any other.

Nothing runs on a schedule: every update cascades from a change. If the sync fails, each project keeps its own status up to date and nothing is lost.

### Public by design

Guppy and its site are public. **`STATUS.json` is public data**: it must never contain private information, credentials, keys, tokens, secrets, internal addresses or personal data. Write every field as if it were going on the project's website.

`guppy/STATUS.md` is never synced. It stays in the project repo, with the same visibility as that repo, so private projects can still publish a public summary through Guppy.

## Project status: `STATUS.json`

Lives at `guppy/STATUS.json` in each project repo, and as `projects/<id>.json` in Guppy. All fields are required except `type` and `wporg_slug`. Required fields with no value are `null`, never omitted. No other fields are allowed.

```json
{
  "id": "nilovelez-pdf-diva",
  "title": "PDF Diva",
  "description": "Free desktop app that gives any PDF a PowerPoint-style presenter view.",
  "status": "active",
  "status_text": "Working on the social media marketing strategy. Version 1.5.0 has been submitted to the Microsoft Store for certification.",
  "last_update": "2026-10-12 18:42:07 +0200",
  "last_update_unix": 1791823327,
  "url": "https://github.com/nilovelez/pdf-diva",
  "status_url": "https://raw.githubusercontent.com/nilovelez/pdf-diva/main/guppy/STATUS.md",
  "icon": null
}
```

| Field | Type | Content |
|---|---|---|
| `id` | string | Project identifier. See [Identifier](#identifier). |
| `title` | string | Display name, for example `PDF Diva`. |
| `description` | string | What the project is, in one sentence. See [Writing `description`](#writing-description). |
| `status` | string | One of the [status values](#status-values). |
| `status_text` | string | Where the project stands now. See [Writing `status_text`](#writing-status_text). |
| `last_update` | string | When the status was last reported, human-readable: `YYYY-MM-DD HH:MM:SS ±HHMM`. |
| `last_update_unix` | integer | The same instant as a Unix timestamp, in seconds. |
| `url` | string | Main link for the project: its repo, or its website if it has no repo. |
| `status_url` | string or `null` | Raw URL of the project's `guppy/STATUS.md`, or `null` if it has none. |
| `icon` | string or `null` | Public URL of the project's icon, or `null`. See [Icon](#icon). |
| `type` | string, optional | What kind of project it is. See [Type](#type). |
| `wporg_slug` | string, optional | Slug of a plugin or theme in the WordPress.org directory. See [WordPress.org slug](#wordpressorg-slug). |

### Identifier

For a project with a GitHub repo, the identifier is its full name (`<owner>/<repo>`) in lowercase, with every run of characters other than `a-z` and `0-9` replaced by a single hyphen. Example: `nilovelez/pdf-diva` → `nilovelez-pdf-diva`. Projects without a repo use `nilovelez-<descriptive-slug>`, lowercase ASCII with hyphens.

The identifier is also the file name in Guppy (`projects/<id>.json`). For projects with a repo, the sync action checks that `id`, `url` and `status_url` match the actual repository and its default branch, so a renamed or transferred repo is detected automatically.

### Icon

`icon` is any public `https` URL, or `null` when the project has no icon (clients then draw a placeholder). The recommended format is a **square 128×128 PNG**, the size WordPress uses for plugin icons. Icons are precomposed: they carry whatever background, effects and corners they need, and clients show them as they are, on a transparent background. Where to host it:

- **An existing public copy**, such as the WordPress.org plugin CDN: `https://ps.w.org/<plugin-slug>/assets/icon-128x128.png?t=<unix time>`. The CDN caches each URL for a very long time, so the `t` parameter is mandatory there: it is the Unix timestamp of the moment the URL is written. Every time the image changes on WordPress.org, write a new timestamp, so the URL changes and the new image is served.
- **The project repo**, through its raw URL, if the repo is public.
- **Guppy**, for private repos or projects without a public copy: add the file as `site/icons/projects/<id>.png` in Guppy and use `https://guppy.manolito.com.es/icons/projects/<id>.png`.

### Type

`type` lets clients offer views for one kind of project. It is optional: leave it out when no value applies, and never set it to `null`.

| Value | Meaning |
|---|---|
| `wordpress-plugin` | A WordPress plugin, whether or not it is published on WordPress.org. |
| `wordpress-theme` | A WordPress theme, whether or not it is published on WordPress.org. |

Tools for WordPress development are neither. The list is closed. Adding a value is a contract change.

### WordPress.org slug

`wporg_slug` is the project's slug in the WordPress.org directory: the last part of `https://wordpress.org/plugins/<slug>/` or `https://wordpress.org/themes/<slug>/`. It often differs from the repo name, so take it from that page, never from the repo. It is only valid when `type` is `wordpress-plugin` or `wordpress-theme`, which says which of the two directories it belongs to.

Add it when the project is published there, not before: **without `wporg_slug`, clients take the project as not published**. While a submission is waiting for review, leave it out, because the slug could belong to somebody else's project.

### Status values

| Value | Meaning |
|---|---|
| `active` | Being worked on. |
| `blocked` | Cannot move forward until something outside the project happens. `status_text` says what and who it is waiting for. |
| `inactive` | Not being worked on right now, and nothing to keep an eye on: paused, or finished and working. This is the normal status of a project that is done. |
| `planned` | Decided, but work has not started. |
| `archived` | Put away by Nilo: he no longer wants to see it among his projects. |

The list is closed. Adding a value is a contract change.

Only Nilo archives a project. An agent never sets `archived`, nor suggests it, on its own: a project that is finished, released or paused is `inactive`. Archived projects are hidden from Guppy's default views but can still be found.

### Updating `last_update`

`last_update` and `last_update_unix` record when the status was last **reported**: the end of the last work session on the project, the one that added the newest entry to the Log in `guppy/STATUS.md`. Every work session updates them, even when `status` stays the same (an `active` project that keeps moving is updated after each session), so a stale date means nobody has worked on the project since. They are not the time the file was committed or synced, and changing only `title`, `description`, `icon`, `type` or `wporg_slug` does not touch them.

Both fields must describe the same instant. Take the timestamp once and format it, instead of reading the clock twice:

```bash
# GNU date (Linux, Git Bash on Windows)
ts=$(date +%s); date -d "@$ts" '+%Y-%m-%d %H:%M:%S %z'; echo "$ts"

# BSD date (macOS)
ts=$(date +%s); date -r "$ts" '+%Y-%m-%d %H:%M:%S %z'; echo "$ts"
```

```powershell
$now = [DateTimeOffset]::Now
$now.ToString('yyyy-MM-dd HH:mm:ss ') + $now.ToString('zzz').Replace(':', '')
$now.ToUnixTimeSeconds()
```

The Guppy generator checks that both fields match and reports any mismatch. When they disagree, `last_update_unix` is the one that counts.

### Writing `description`

- One sentence that says what the project is and who it is for.
- It describes the project, not its status. It rarely changes.
- Plain text, under 200 characters.

Example: "Free desktop app that gives any PDF a PowerPoint-style presenter view."

### Writing `status_text`

`status_text` must be short enough to read at a glance and complete enough that an agent can understand it and rewrite it without any other context.

- **One or two sentences, under 200 characters.** Plain text: no Markdown, links or line breaks.
- **Say where the project stands and what comes next.** If `blocked`, start with what it is waiting for and from whom.
- **Make it self-contained.** No references to conversations, and no relative dates ("yesterday", "last week"). Name versions, platforms and third parties: "the WordPress.org plugin directory", not "the directory".
- **Rewrite it in full every time.** Do not append to it. The history belongs in the log in `guppy/STATUS.md`.
- **Leave the detail out.** Anything that does not fit goes in `guppy/STATUS.md`.

Examples:

- `blocked`: "Waiting for approval from the WordPress.org plugin directory to publish version 1.0."
- `active`: "Working on the social media marketing strategy. Version 1.5.0 has been submitted to the Microsoft Store for certification."
- `inactive`: "Version 1.0.0 is published and works. No further work is planned."

## Public site

Everything public lives in `site/` in the Guppy repo and is deployed to GitHub Pages. Some files are generated and some are maintained by hand:

| File | Maintained | Content |
|---|---|---|
| `site/index.html` | By hand | Dashboard, the home page: a static page that reads `projects.json` in the browser, so it never needs regenerating. By default it shows every project except archived ones. |
| `site/plugins/index.html` | By hand | Plugins: the projects whose `type` is `wordpress-plugin`, except archived ones. For those with a `wporg_slug`, the browser asks the WordPress.org API for their version, rating, active installs, last update, tested version and required PHP. Bands with the major WordPress releases separate the plugins updated after and before each one. |
| `site/about/index.html` | By hand | About page: links to the published pages and files. |
| `site/projects/index.html` | By hand | Redirect to the dashboard, which used to live at `/projects/`. |
| `site/guppy.css` | By hand | Styles shared by every page. |
| `site/guppy.js` | By hand | Code shared by the dashboard and the plugins page. |
| `site/index.json` | By hand | API entry point: lists the pages and the available endpoints. |
| `site/projects.json` | Generated | All project statuses. Nobody edits it by hand. |
| `site/projects.md` | Generated | The same data for humans and agents. Nobody edits it by hand. |
| `site/wordpress-releases.json` | Generated | Release date of every major WordPress version, for the plugins page. The `Publish site` action adds each new version the first time it runs after the release, so it can lag behind. Nobody edits it by hand. |

`site/` leaves room for Guppy to publish other things later, each with its own files next to these.

### `index.json`

```json
{
  "name": "Guppy",
  "description": "Nilo Vélez's personal project manager.",
  "pages": {
    "dashboard": "https://guppy.manolito.com.es/",
    "plugins": "https://guppy.manolito.com.es/plugins/",
    "about": "https://guppy.manolito.com.es/about/"
  },
  "endpoints": {
    "projects": {
      "json": "https://guppy.manolito.com.es/projects.json",
      "md": "https://guppy.manolito.com.es/projects.md",
      "schema": "https://github.com/manuelstone/guppy/blob/main/schema/projects.schema.json"
    }
  }
}
```

A new page or endpoint is added here when Guppy starts publishing something new.

### `projects.json`

```json
{
  "generated": "2026-10-15 10:00:00 +0000",
  "generated_unix": 1792058400,
  "projects": [
    { "id": "nilovelez-pdf-diva", "...": "every field of STATUS.json" }
  ]
}
```

- `generated` and `generated_unix` follow the same convention as `last_update`, in UTC. They only change when the project data changes.
- `projects` contains one entry per file in `projects/`, each with exactly the fields of `STATUS.json`, sorted by `id` so that diffs stay small. Clients sort and group as they need.

### `projects.md`

The same data in a Markdown document for humans and agents. Projects are grouped by status in this order: `blocked`, `active`, `planned`, `inactive`, `archived`. Within each group, the most recently updated come first. Each project shows its title (linked to `url`), its `status_text` and its `last_update`.

## Endpoints

- `https://guppy.manolito.com.es/` — dashboard
- `https://guppy.manolito.com.es/plugins/` — WordPress plugins
- `https://guppy.manolito.com.es/about/` — links to the published pages and files
- `https://guppy.manolito.com.es/index.json` — API entry point
- `https://guppy.manolito.com.es/projects.json`
- `https://guppy.manolito.com.es/projects.md`

GitHub Pages caches responses for a few minutes. Clients that need a fresh copy add a `nocache` query parameter with the current Unix timestamp, for example `projects.json?nocache=1792058400`.

## Changing the contract

Any change to fields, types or status values is made in this document and in `schema/` in the same commit, and announced to Nilo, because every project and client depends on it.
