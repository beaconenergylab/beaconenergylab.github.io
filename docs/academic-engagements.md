# BEACON Around the World

The public page at `/news/around-the-world/` uses `_data/conferences.json` as the academic engagement archive (the filename is retained for compatibility). Each approved event appears on the map and in the event list. Category labels and marker colors are defined in `_data/engagement_categories.json`.

## Adding an event

- Use a unique `id`, ISO `date`, display `date_label`, year, event name, city, country, continent, and coordinates.
- Set `category` to one of `conference`, `workshop`, `outreach`, `competition`, or `professional`.
- Enter a concise verified `role` and `summary`, an appropriate `era` (historical or beacon), and the affiliation at the time. Keep the source in the data for provenance; the event detail does not link away to the source.
- Reuse the same city coordinates for multiple events in the same city to group pins.
- Set `approved: true` only after verifying that the event can be published. For older records, the all-years archive filter keeps the history accessible.

## Curated event photos

Use only photographs explicitly approved for website publication. Store them in a local folder under `assets/images/engagements/<event-id>/`.
For each photo, record `image`, optional `thumbnail`, descriptive `alt`, optional `caption`, optional `credit`, and `approved: true` in the event's `photos` array. Until photographs are approved, keep `photos: []`. A neutral placeholder appears automatically. The interface displays at most four approved images per event and at most two thumbnails per map hover preview. It never loads an uncontrolled external gallery.

Example:

```json
"photos": [
  {
    "image": "/assets/images/engagements/example/poster.webp",
    "thumbnail": "/assets/images/engagements/example/poster-thumb.webp",
    "alt": "Researcher presenting a poster at the event",
    "caption": "Student poster session",
    "credit": "Photo credit if required",
    "approved": true
  }
]
```
