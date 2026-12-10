---
layout: default
title: People
section: People
summary: The people of BEACON Lab.
permalink: /people/
---
<section class="people-hero">
  <div class="wrap people-hero-inner"><div><h1>People</h1><p>The people of BEACON Lab.</p></div></div>
  <div class="wrap people-hero-credit"><a href="{{ '/image-credits/' | relative_url }}">Illustrative photograph · Image credits</a></div>
</section>
<div class="wrap content people-directory">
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
</div>
