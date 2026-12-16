---
layout: page
title: People
section: People
summary: Meet the humans behind the equations at BEACON.
permalink: /people/
collaborator_map: true
---
<div class="people-directory">
  <section class="people-section" aria-labelledby="founder">
    <div class="people-section-heading"><h2 id="founder">Founder</h2><span aria-hidden="true"></span></div>
    <div class="people-feature-grid">
      {% assign founders = site.data.members | where: "directory_group", "founder" %}
      {% for person in founders %}{% include people-card.html person=person horizontal=true %}{% endfor %}
    </div>
  </section>
  <section class="people-section" aria-labelledby="researchers">
    <div class="people-section-heading"><h2 id="researchers">Researchers</h2><span aria-hidden="true"></span></div>
    {% assign researchers = site.data.members | where: "directory_group", "researchers" %}
    {% if researchers.size == 0 %}<p class="people-section-description">Reserved for future Ph.D. students, postdoctoral researchers and research assistants. No current openings are implied.</p>{% else %}<p class="people-section-description">Meet the researchers of BEACON Lab.</p>{% endif %}
    <div class="people-card-grid">
      {% for person in researchers %}{% include people-card.html person=person %}{% endfor %}
      {% if researchers.size == 0 %}{% for person in site.data.people_placeholders.researchers %}{% include people-card.html person=person placeholder=true %}{% endfor %}{% endif %}
    </div>
  </section>
  <section class="people-section" aria-labelledby="alumni">
    <div class="people-section-heading"><h2 id="alumni">Alumni</h2><span aria-hidden="true"></span></div>
    {% assign alumni = site.data.members | where: "directory_group", "alumni" %}
    {% if alumni.size == 0 %}<p class="people-section-description">Reserved for future alumni and their professional journeys.</p>{% else %}<p class="people-section-description">Former members of BEACON Lab.</p>{% endif %}
    <div class="people-feature-grid">
      {% for person in alumni %}{% include people-card.html person=person horizontal=true %}{% endfor %}
      {% if alumni.size == 0 %}{% for person in site.data.people_placeholders.alumni %}{% include people-card.html person=person horizontal=true placeholder=true %}{% endfor %}{% endif %}
    </div>
  </section>

  <section class="people-section collaborator-network" aria-labelledby="collaborator-network" data-collaborator-network>
    <div class="people-section-heading"><h2 id="collaborator-network">Collaborator Network</h2><span aria-hidden="true"></span></div>
    <p class="people-section-description">Good research rarely happens in isolation. Explore the research groups and academic connections behind our projects.</p>
    {% assign collaborators = site.data.collaborators %}
    {% assign institutions = collaborators | map: "institution" | uniq %}
    {% assign countries = collaborators | map: "country" | uniq %}
    <div class="conference-stats" aria-label="Collaborator network statistics"><div><strong>{{ collaborators.size }}</strong><span>Research groups</span></div><div><strong>{{ institutions.size }}</strong><span>Universities</span></div><div><strong>{{ countries.size }}</strong><span>{% if countries.size == 1 %}Country{% else %}Countries{% endif %}</span></div></div>
    <div class="conference-map-frame"><div id="collaborator-map" class="conference-map" role="region" aria-label="Interactive map of collaborating research groups" hidden></div><p class="conference-map-fallback" data-collaborator-fallback>Interactive map unavailable. Explore the research groups below.</p></div>
    <div class="conference-legend"><span><i class="conference-dot historical"></i>Collaborating research group</span></div>
    <div class="collaborator-grid">
    {% for group in collaborators %}
      <article class="collaborator-card" id="collaborator-{{ group.id | escape }}" data-collaborator-record data-lat="{{ group.latitude }}" data-lng="{{ group.longitude }}">
        <div data-collaborator-content>
          <p class="eyebrow">{{ group.institution | escape }}</p>
          <h3>{{ group.name | escape }}</h3>
          {% unless group.id == "tang-fau" %}<p><strong>{{ group.lead | escape }}</strong></p>{% endunless %}
          <p class="conference-place">{{ group.city | escape }}, {{ group.country | escape }}</p>
          <p>{{ group.context | escape }}</p>
          <p class="collaborator-project-heading">Connected research projects</p>
          <div class="collaborator-project-links">{% for slug in group.project_slugs %}{% assign project = site.projects | where: "slug", slug | first %}{% if project %}<a href="{{ project.url | relative_url }}">{{ project.title | escape }}</a>{% endif %}{% endfor %}</div>
        </div>
        <button class="button secondary" type="button" data-show-collaborator hidden>Locate on map ↑</button>
      </article>
    {% endfor %}
    </div>
    <p class="conference-context">This network recognizes project-level academic collaboration and the original research affiliations. It does not imply formal institutional partnerships or membership in BEACON Lab.</p>
  </section>
</div>
