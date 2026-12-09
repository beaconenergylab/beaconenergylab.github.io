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
