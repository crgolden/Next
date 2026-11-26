# crgolden.com rendered inventory (crgolden-a7)

Source: built `crgolden.com/dist/` (7 pages), served in playwright-cli session `inventory` via `.claude/audits/playwright/serve-dist.js`, extracted by `.claude/audits/site-inventory/rendered-outline.js`. Architecture case-study bodies extracted separately by `architecture-cases.js`.

## Current structure (flat)

Nav on every page (the `header a, nav a` selector returns the 7 links 3 times; which 3 containers is unverified, see source inventory): Work, Architecture, Observability, Operations, Method, About, Contact (`/about#contact`). Footer repeats nav + email, GitHub, LinkedIn, Stack Overflow.

| Page | h1 | Sections |
|---|---|---|
| `/` | Chris Golden | #hero, #proof (3 cards: platform / monitoring / method), #portfolio (4 apps, duplicate of /work top), #about (duplicate of /about intro + 3 principles) |
| `/about` | It's not just designing systems... | #about, #experience, #education, #community, #contact |
| `/work` | The applications | #portfolio (4 apps + 6 platform services + 2 shared libraries), #stack (9 layers) |
| `/architecture` | The platform and its decisions | 3 case studies, 5 Well-Architected pillars |
| `/observability` | Observable by design | 5 principles, synthetic walkers, live-dashboards CTA |
| `/operations` | Operating the platform | #disciplines (6), #inventory (8-row what-runs-where table) |
| `/method` | Engineering method | #coverage (legend, 3 interactive steps, 4 decisions), #house-rules (14) |

## Hierarchy rooted at Chris Golden, mapped from the current site

- I. Chris Golden: Solution Architect, Denver (`/` #hero, 43w intro)
  - A. Work (`/about#experience`, "A decade across financial services, e-commerce, print logistics, and insurance")
    1. Senior Software Engineer, Charles Schwab, 2019-Present (2 bullets: team of ten; regulated delivery)
    2. Software Engineer, Clarity Ventures, 2018-2019 (3 bullets; the third links the reference architecture to C)
    3. Software Engineer, The Propago Platform, 2017 (2 bullets)
    4. Applications Programmer, Progressive Insurance, 2015-2017 (1 bullet)
    5. Contact Center Supervisor, Progressive Insurance, 2011-2015 (1 bullet)
  - B. Education (`/about#education`, "Communication first, then computer science.")
    1. BS, Computer Science, UCCS, 2015
    2. BA, Applied Communication, UCCS, 2011
  - C. The platform (`/work`, `/architecture`, `/observability`, `/operations`; home #proof "Ten applications behind one sign-in")
    1. Applications, with decision text: Identity, Inventory, Churches, Librarian (`/work#portfolio`, also on `/`)
    2. Platform services, no decision text: Curator, Manuals, Products, Directory, Functions, Infrastructure
    3. Shared libraries, no decision text: Shared, Modules
    4. Stack, layer by layer (`/work#stack`): frontend, backend/BFF, identity and security, data, background work, observability, hosting, quality, this site (~67 chips)
    5. Architecture (`/architecture`): 3 case-study `<article>`s, each a Challenge / Decision / Outcome `<dl>` (one identity plane / three BFFs, 152w; idle connections on App Service, 143w; observability against its own failure modes, 107w); five pillars (reliability, security, cost, operational excellence, performance)
    6. Observability (`/observability`): absence never means health; metrics that only fire on error do not exist; instrumentation left out on purpose; cross-language trace context; synthetic traffic on the real login path; live dashboards (mailto CTA)
    7. Operations (`/operations`): TLS by hook, backups that restore, health and alerts, daily boundary rebuild, patching as a decision, capacity and storage; what runs where (SQL Server, PostgreSQL, MongoDB, Redis, Elasticsearch+Kibana, IIS, Grafana stack, Uptime Kuma)
  - D. Method (`/method`)
    1. Coverage: legend (Won / Open / Escalated / Parked), how the count grows, find the tests (interactive truth table), nothing is lost, 4 decisions
    2. House rules: 14 numbered rules
  - E. Community (`/about#community`)
    1. Stack Overflow since 2013 (c#, asp.net-core, logging, mocking, swagger)
    2. Teaching: Code.org volunteer 2015-Present; TEALS (Microsoft Philanthropies) 2018-Present
  - F. About / principles (`/about#about`, repeated on `/`): 3 intro paragraphs, 3 principles, off the clock (Lone Tree, snowboarding, dog)
  - G. Contact (`/about#contact`, "Open to solution architecture roles."): GitHub, LinkedIn, Stack Overflow, email, location

## Extractor blind spots (closed from source)

`rendered-outline.js` records h1-h6, p, li, tr, summary, labelled svg/img and loose links. It does not record `dl`/`dd` or unlabelled svg, so these rendered blocks are missing above and come from the source graph (`graph.html`):
- `/observability` reference `<dl>` with 6 rows: Pipeline, Datasources, Exporters, Dashboards, Sign-in, Independent uptime (`Observability.astro:58-71`, dt at 59/61/63/65/67/69; CTA h3 at 75).
- The CodeCard, which lays out the résumé as source (`About.astro:58`), on `/about` and on `/` via `About variant="home"` (`index.astro:17`).
- FleetDiagram: full on `/architecture` (`architecture.astro:58`), compact in the hero (`Hero.astro:31`).

## Findings from the render

- Work (A) and Education (B) exist only as sections of `/about`; neither has its own page or nav entry. The nav's "Work" means the platform (C), not employment, so "Work" names two different things.
- Home repeats 4 apps and the About intro verbatim; `/about` repeats the 3 principles.
- Home says "Ten applications"; `/work` lists 12 entries (10 apps and services + 2 libraries).
- Contact is a nav item pointing at an anchor inside `/about`.
- `/architecture` main content has zero anchors, so the three case studies name applications and decision records a reader cannot reach from there.
- `/observability` goes from its one `h1` straight to six `h3` cards with no `h2`, so the six reference rows sit under no heading.
- `/method` house rule 14 publishes an older wording ("custom CSS has to say why it exists in a comment", `HardLines.astro:16`). The fleet rule now admits no authored CSS at all, with a justification or test closing nothing (`AGENTS/CODE-STYLE.md:58`).
