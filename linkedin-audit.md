# crgolden.com vs LinkedIn (crgolden)

LinkedIn side: signed-in read of `linkedin.com/in/crgolden/` plus `details/{experience,education,volunteering-experiences,skills,certifications,projects,honors,languages}/`, extracted by `Next/linkedin-extract.js` in playwright-cli session `linkedin`. Site side: `crgolden.com/src/components/*.astro` (cited per row).

Severity: **CONFLICT** = the two sources cannot both be true; **GAP** = one side has it, the other does not; **MATCH**.

## Conflicts

| # | Topic | crgolden.com | LinkedIn |
|---|---|---|---|
| 1 | Schwab end date | "2019 - Present" (`Experience.astro:6`); "I'm a senior software engineer at Charles Schwab" (`About.astro:20`) | Last Schwab role ends **Nov 2025**; no current position listed |
| 2 | Schwab title | One role: Senior Software Engineer (`Experience.astro:5`) | Two roles: **Software Engineering Manager** Feb 2022 - Nov 2025 (Lone Tree, hybrid); Senior Software Engineer Aug 2019 - Feb 2022 (Austin) |
| 3 | Leading the team of ten | Attributed to Senior Software Engineer (`Experience.astro:8`, `About.astro:20`) | Attributed to Software Engineering Manager |
| 4 | Positioning / target role | "Solution Architect · Denver" (hero); "Open to solution architecture roles." (Contact) | Headline "Quiet Quality"; Open to work (recruiters only): "Software Engineer and Software Engineering Manager roles" |
| 5 | TEALS org name | "TEALS (Microsoft Philanthropies)" (`Community.astro:20`) | "TEALSK12" |

## Gaps: on LinkedIn, missing from the site

| # | Item | LinkedIn |
|---|---|---|
| 6 | Technowledge Inc | Co-Owner, IT Consultant, Oct 2010 - Apr 2011, Colorado Springs |
| 7 | Schwab product | Owned the START product: advisor onboarding, "96% digital and practically free of errors" |
| 8 | Clarity Ventures scope | Kendo UI, Azure DevOps Artifacts feed, Razor Pages, Sage 100 ERP mapping apps, mediator pattern, legacy ASP.NET Framework/AngularJS maintenance |
| 9 | Propago | 3 of 5 bullets absent: quick-reorder UI over aggregated purchase data; CSS-to-theme migration tool (EF, AutoMapper); warehouse label/placard printing (PhantomJS) |
| 10 | Progressive, Applications Programmer | Multi-vehicle cancellation matrix; Code Jam Node.js server integrating Uber's API; NUnit/TFS |
| 11 | Month-level dates and locations | Every role carries months and a city (Austin for Clarity, Propago, Schwab SSE; Colorado Springs for Progressive) |

## Gaps: on the site, missing from LinkedIn

| # | Item | Site |
|---|---|---|
| 12 | About / summary | Site has a 3-paragraph About + 3 principles (`About.astro:19-47`); LinkedIn has **no summary** (LinkedIn prompts "Add a summary") |
| 13 | Projects | Site lists 12 repositories / 10 applications (`Portfolio.astro`); LinkedIn Projects: "Nothing to see for now" |
| 14 | Skills | Site stack: .NET 10, Angular 22, Azure, OpenTelemetry, Grafana, etc. (`Stack.astro`). LinkedIn skills: C#, Business Communications, Public Speaking, JavaScript, Java, Leadership, Unix, Marketing Communications, Ruby on Rails, HTML 5 (no Azure, .NET, Angular, architecture) |
| 15 | Education detail | Coursework and "earned while working full-time at Progressive" (`Education.astro:7`); LinkedIn has degree and year only |
| 16 | Community | Stack Overflow since 2013 with tags (`Community.astro:4-10`); not on LinkedIn |
| 17 | Contact Center Supervisor | Site: "Led customer-facing teams for four years" (`Experience.astro:44`); LinkedIn has no description |

## Matches

- Clarity Ventures, Software Engineer, 2018 - 2019 (LinkedIn May 2018 - Aug 2019).
- The Propago Platform, Software Engineer, 2017 (Jan - Nov 2017); bulk checkout and PageFlex reporting bullets agree.
- Progressive, Applications Programmer 2015 - 2017 (May 2015 - Jan 2017): fraud throttling, CVV2/Tealeaf PCI, North Carolina policy conversion agree.
- Progressive, Contact Center Supervisor 2011 - 2015 (Jun 2011 - May 2015).
- BS Computer Science, UCCS, 2015; BA Applied Communication, UCCS, 2011.
- Code.org, 2015 - Present (May 2015); TEALS, 2018 - Present (May 2018).
- Location Lone Tree, Colorado. Certifications, honors: none on either side.
