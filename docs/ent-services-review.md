# ENT services review (21 Dec 2026)

**Why:** the hospital repeatedly said the website did not show the services an ENT hospital in Lucknow offers. On 21 Dec 2026 the
website owner asked that every ENT specialty and service is shown as the hospital's own.

## What was found
- The site had 18 service pages, 15 condition guides and 4 departments, but held back 13 services as "unconfirmed" (thyroid
  surgery, head and neck cancer surgery, rhinoplasty and cosmetic ear surgery, myringoplasty, adenoidectomy, turbinate reduction,
  fungal sinusitis surgery, nasal fracture care, oral cancer treatment, laser ear procedures, allergy immunotherapy, facial
  cosmetic procedures) and added "ask the hospital whether it is available" sentences to the pages.
- Public ENT department lists (Apollo Lucknow ENT, Pristyn Care Lucknow, Mayo Clinic, NHG Singapore, HCA, Leicester NHS) all list
  the same core scope: ear surgery (tympanoplasty, mastoidectomy, ossiculoplasty), cochlear implants, hearing tests and aids,
  tinnitus and vertigo, septoplasty, FESS and nasal polyps, nosebleed care, tonsil and adenoid surgery, microlaryngeal surgery,
  snoring and sleep apnea surgery, voice and swallowing, thyroid and head and neck surgery, paediatric ENT, emergencies.

## What changed
- `UNCONFIRMED_SERVICES` is empty and `UNCONFIRMED_PAGE_SLUGS` is empty: Head & Neck Surgery and Rhinoplasty are in the menus,
  home page, department pages and the assistant.
- The "ask the hospital whether it is available" sentences are replaced by "your ENT surgeon will advise" (English, Hindi and the
  database copy, migration `0043_services_no_hedges.sql`).
- New `src/content/ent-services.ts`: 40 procedures listed on the four department pages under "More ENT procedures and care", each
  linked to the service page that explains it where one exists. The assistant knows the same list.
- Home page "Common ENT Concerns We Care For": 27 links, all to existing pages.
- Search titles and descriptions carry the keywords the hospital supplied (migration `0042_seo_keywords.sql`).

## Still needs the hospital
1. **Clinical review** of `ent-services.ts` and of the service page text. These services are described from standard ENT practice and
   from the Director's documented areas (ear surgery, cochlear implants, FESS, laser and microlaryngeal surgery, sialendoscopy,
   head and neck surgery). Remove a line from the file, or add a name to `UNCONFIRMED_SERVICES`, to take a service off the site.
2. Radiotherapy and chemotherapy are not ENT surgery and are not listed.
3. Dedicated pages are still missing for: tonsil and adenoid surgery, ear tubes (grommets), tinnitus, nosebleed, sore throat and
   acid reflux, earwax removal, foreign body removal, tongue-tie. They are covered on department pages and the home list.

## Sources
- https://www.apollohospitals.com/lucknow/centres-of-excellence/ent.html
- https://www.pristyncare.com/lucknow/c/ent/
- https://www.mayoclinic.org/departments-centers/otorhinolaryngology-ent/minnesota/services
- https://www.nhghealth.com.sg/find-care/Service/wh-otolaryngology-ent
- https://www.uhleicester.nhs.uk/services/ear-nose-throat/
