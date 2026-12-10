# BEACON Lab content guide

The site uses Jekyll. Edit data once, then shared templates render it across relevant pages.

- Navigation: `_data/navigation.json`; research areas: `_data/areas.json`.
- Project: create a Markdown file in `_projects/` with title, slug, summary, areas, featured and order. Add attribution and verified findings in its body.
- Publication: add Markdown with title, authors (string), year (integer), venue, type (journal/conference/report), summary, doi (full URL), projects (list of project slugs), and optional bibtex. The publication library, project pages and homepage use these records.
- Resource: add Markdown to `_resources/` with title, summary, type (software/dataset/tool/technical), link, license and projects.
- Blog: add Markdown to `_articles/` with title, date, author, summary and tags. Body supports Markdown and fenced code. No sample posts are published. Math rendering can be added during design review.
- News: add Markdown to `_news/` with title, date, author, summary and type (news/award/talk).

Example publication front matter (template only, do not publish as a record):

```yaml
---
title: "Verified paper title"
authors: "Confirmed author list"
year: 2027
venue: "Confirmed venue"
type: journal
summary: "Approved summary"
projects: [wake-net]
doi: "https://doi.org/REPLACE"
---
```

## Launch checklist

- Final design and original logo files; image rights and alt text.
- Confirm biographies, project attribution, publications, licenses and contact information.
- Hide or simplify empty researcher, alumni, teaching and opportunity sections before public launch if still empty.
- Test Jekyll build, navigation links, filters with real records, mobile layout, keyboard operation, focus, contrast, screen reader headings and external font fallback.
- Owner approves merge, visibility change and Pages configuration separately.

## BEACON authors and member profiles

The member registry is `_data/members.json`. Add a confirmed BEACON researcher only when their public profile is approved. Each entry contains a stable unique `id`, canonical `name`, `role`, and internal `profile_url` pointing to an existing member page or profile anchor. Keep names in publication records consistent with the canonical member name. The shared publication-authors include automatically renders registered authors in bold and links them to their profile. External co-authors retain regular text and original author order. Do not add external collaborators to the registry unless they are confirmed BEACON members. Test the link whenever adding a profile, and retain appropriate historical affiliation and authorship credit. The registry is not evidence that a paper was produced at BEACON; publication research-origin metadata remains separate.

## People directory

The People landing page has Founder, Researchers and Alumni sections. Confirmed people are sourced from `_data/members.json` using the `directory_group` field (founder, researchers or alumni). Give each real member an approved internal profile URL and optionally a photo path, avatar kind, and directory summary. The shared card include renders an internal Full Bio link only for actual profiles. Illustrative future-role cards are kept separately in `_data/people_placeholders.json`, are explicitly labeled placeholders and have no links or recruiting claims. They disappear from the relevant group when real members are added. The founder's existing biography resides at /people/ann-mary-toms/. The Collaborators directory section is omitted for now; if approved later, use confirmed organization logos with no external hyperlinks. Do not use invented portraits or affiliations.
