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

## Individual profile tabs

Keep the approved biography above the tab interface. The founder has Education (default), Professional Experience, Teaching, Research, and Awards & Leadership. Do not add a Publications tab to the founder; the main publication library serves that purpose. Use the reusable `data-profile-tabs` structure and CSS/JS on future member profiles, omitting irrelevant tabs. Each tab links to its panel ID and has a matching panel labelled by its tab ID. Without JavaScript, all panels remain accessible. For researchers and alumni, a tab named **Publications at BEACON** can use `{% include member-beacon-publications.html member_id=member.id %}` with the relevant stable member ID. Add `beacon_member_ids` (an array of stable member IDs) to a publication only when the relevant research was produced during their BEACON association and attribution is verified. Do not infer this from name matching or current membership. Preserve these associations for alumni. No student or alumni profiles are created until real members and their content are approved.

## Profile photograph collages

Use the reusable `member-profile` layout for individual biographies and supply the member's canonical `member_id` in front matter. Insert an HTML comment `<!-- PROFILE_TABS_START -->` between the biography and tabs so the collage can move below the biography on mobile. The collage is hidden entirely when no approved photographs are tagged to the member. Desktop profiles use a roughly 70/30 split; there is no visible gallery heading. The newest approved photos are selected by ISO date, default five, optionally set `photo_limit: 7` in profile front matter (maximum seven). The newest is large, subsequent tiles form a two-column mosaic. The original photograph opens in a same-page accessible dialog with caption and date. Older approved photos remain in the shared collection, including photos of alumni.

The central photo metadata file is `_data/profile_photos.json`. Upload each approved image once under `assets/images/people/memories/`; use an optimized thumbnail optionally. Record the image ID, local image path, optional local thumbnail path, ISO date (YYYY-MM-DD), factual caption, meaningful alt text, member IDs for the people actually shown, and `approved: true`. Optional `position` sets a CSS object-position value (e.g. 50% 30%) to protect important details in crops. All tagged members share the same image record. Verify consent of people shown, image ownership and release permissions, and remove sensitive metadata before uploading. This repository is public: do not commit unapproved images, private notes, or even metadata about photographs not cleared for public release. No stock photos or invented lab memories. The initial collection is empty.

## Research navigation

The six research area summaries are displayed on the homepage only. The Research page is the project portfolio, retaining its green area tags and individual project pages. The homepage area cards and member interest links use `/research/?area=AREA_ID` to filter the portfolio; `/research/#projects` displays all projects. Keep area IDs and project area assignments consistent in the centralized data. The empty Collaborations section is omitted from the Research page for now; individual project acknowledgment sections remain in place.

## Homepage video hero

The homepage uses a licensed 1920×1080 coastal wind farm clip (Aliceinthealice, CC0) from Wikimedia Commons, loaded from the original media URL. It plays muted, loops inline, includes a pause/play control and is not loaded for reduced-motion or data-saving visitors. The full-HD preview still and original sunset image provide fallbacks. Keep the navy contrast overlay, heading, actions and media credits intact. Prefer a locally hosted optimized WebM/MP4 if the original file is later downloaded and verified; the current version depends on Wikimedia media availability and browser codec support. Verify playback, pause, reduced-motion and mobile behavior before launch.

## About BEACON

The About page includes Mission & Vision, Our Story (official lighthouse mark only, without a duplicate wordmark or acronym breakdown), Research Philosophy (six principles), and Our Commitment to Researchers. Preserve the independent-platform disclosure and appropriate attribution for earlier research. The commitment describes the intended future research culture rather than an existing student program. The page uses the same shared navy page banner as the rest of the website.

## Official logo assets

Use the original uploaded vector `assets/images/logo-full.svg` for the light masthead and About page lighthouse emblem. The square `avatar-lamp.svg` is the favicon, with `avatar-lamp.png` as a raster fallback. Retain original brand assets unchanged. Do not use enlarged screenshots or the legacy raster mark for new logo placements.

## Publication chronology

Every publication has a numeric `publication_order` key: four-digit publication year followed by a within-year sequence number (higher means more recent, not a month). Use the verified relative chronology when assigning new keys and keep the visible year and citation metadata unchanged. The homepage, library, project-related publication lists and member publication lists sort descending by this key. In 2023 CORS precedes the master's thesis.

## BEACON Around the World

Conference records live in `_data/conferences.json`. Include only verified personal attendance and public details. Set a stable id, name, ISO event start date, date_label, year, city, country, continent, city-center latitude and longitude, attending member_ids, era (historical or beacon), original affiliation, factual summary, and approved:true. Optionally add project_slugs, publication_slugs, photo_id from the approved central photo library, news_url and public conference source. Historical attendance during the founder's Ph.D. is temporarily included with explicit University of Houston / Renewable Power Grids Lab attribution and teal markers, distinct from crimson BEACON-era records. Review this policy in 2031 (five years after 2026 launch preparations); do not automatically delete records. Statistics reflect the displayed filters, including historical attendance by default. News articles remain separate and start from graduation onwards. Leaflet 1.9.4 and standard OSM tiles are externally hosted; preserve attribution, avoid bulk/offline tile requests, and reconsider the tile provider if traffic grows. The accessible list remains usable if scripts or map tiles fail.

## BEACON Grid Challenge

Mission 01 is an original, client-side educational game at /resources/grid-challenge/. Its art uses a single isometric projection and reusable procedural building and energy asset functions. All numerical data are synthetic, not unpublished research results. The pure simulation and discrete exhaustive benchmark are in assets/js/grid-challenge.js, with isolated page styling in assets/css/grid-challenge.css. Normal and storm scenarios have feasible budget-compliant solutions; verified all 2,106 discrete combinations for SOC bounds and energy balance. No external game libraries or server required. Personal bests use browser localStorage only. Add future missions as separate scenario modules after review; do not claim validated design results. Preserve accessible controls and reduced motion.

### Game journey and mission release

The game entrance is /resources/grid-challenge/ and Mission 01 now lives at /resources/grid-challenge/mission-01/. _data/grid_missions.json defines the mission cards, availability, research connections and URLs. Original SVG concept thumbnails live in assets/images/grid-challenge/. Unreleased missions must remain marked Coming soon and cannot be played. Campaign mode requires completion of preceding released missions; free play bypasses progression but not release status. Mode uses the URL and browser localStorage. Mission 01 completion is derived from the existing valid budget-compliant best scores (either scenario); both scenarios are independently tracked. Preserve existing localStorage keys when updating the game. Future mission implementations should set beacon-grid-completed-ID only after successful completion, and enforce campaign restrictions on their own pages as well. No sign-in is required.

## Collaborator Network

The People page includes a map and project-linked cards for research collaborators. Maintain _data/collaborators.json with the research group, academic lead, institution, public campus/city coordinates, project_slugs, attribution context and internal verification reference. References are retained in source records but not rendered as outbound links. Use project-level collaboration and historical research affiliation language, not claims of institutional partnership. Do not register collaborators as BEACON members. The map uses the existing Leaflet/OSM provider with required attribution and a usable text fallback. Add new relationships only after confirmation.
