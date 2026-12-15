-- A shared revision for cached anonymous HTML. Only public CMS inputs are watched.
CREATE TABLE public_content_revision (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL
);
INSERT INTO public_content_revision (id, revision) VALUES (1, 0);

CREATE TRIGGER public_revision_announcements_insert AFTER INSERT ON announcements
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_announcements_update AFTER UPDATE ON announcements
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_announcements_delete AFTER DELETE ON announcements
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_articles_insert AFTER INSERT ON articles
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_articles_update AFTER UPDATE ON articles
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_articles_delete AFTER DELETE ON articles
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_doctor_schedules_insert AFTER INSERT ON doctor_schedules
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_doctor_schedules_update AFTER UPDATE ON doctor_schedules
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_doctor_schedules_delete AFTER DELETE ON doctor_schedules
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_doctor_specialities_insert AFTER INSERT ON doctor_specialities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_doctor_specialities_update AFTER UPDATE ON doctor_specialities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_doctor_specialities_delete AFTER DELETE ON doctor_specialities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_doctors_insert AFTER INSERT ON doctors
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_doctors_update AFTER UPDATE ON doctors
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_doctors_delete AFTER DELETE ON doctors
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_equipment_insert AFTER INSERT ON equipment
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_equipment_update AFTER UPDATE ON equipment
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_equipment_delete AFTER DELETE ON equipment
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_facilities_insert AFTER INSERT ON facilities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_facilities_update AFTER UPDATE ON facilities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_facilities_delete AFTER DELETE ON facilities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_faqs_insert AFTER INSERT ON faqs
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_faqs_update AFTER UPDATE ON faqs
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_faqs_delete AFTER DELETE ON faqs
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_feature_flags_insert AFTER INSERT ON feature_flags
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_feature_flags_update AFTER UPDATE ON feature_flags
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_feature_flags_delete AFTER DELETE ON feature_flags
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_homepage_banners_insert AFTER INSERT ON homepage_banners
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_homepage_banners_update AFTER UPDATE ON homepage_banners
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_homepage_banners_delete AFTER DELETE ON homepage_banners
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_insurance_providers_insert AFTER INSERT ON insurance_providers
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_insurance_providers_update AFTER UPDATE ON insurance_providers
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_insurance_providers_delete AFTER DELETE ON insurance_providers
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_media_assets_insert AFTER INSERT ON media_assets
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_media_assets_update AFTER UPDATE ON media_assets
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_media_assets_delete AFTER DELETE ON media_assets
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_seo_metadata_insert AFTER INSERT ON seo_metadata
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_seo_metadata_update AFTER UPDATE ON seo_metadata
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_seo_metadata_delete AFTER DELETE ON seo_metadata
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_specialities_insert AFTER INSERT ON specialities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_specialities_update AFTER UPDATE ON specialities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_specialities_delete AFTER DELETE ON specialities
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_testimonials_insert AFTER INSERT ON testimonials
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_testimonials_update AFTER UPDATE ON testimonials
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_testimonials_delete AFTER DELETE ON testimonials
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_treatments_insert AFTER INSERT ON treatments
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_treatments_update AFTER UPDATE ON treatments
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_treatments_delete AFTER DELETE ON treatments
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_url_redirects_insert AFTER INSERT ON url_redirects
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_url_redirects_update AFTER UPDATE ON url_redirects
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_url_redirects_delete AFTER DELETE ON url_redirects
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;

CREATE TRIGGER public_revision_website_settings_insert AFTER INSERT ON website_settings
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_website_settings_update AFTER UPDATE ON website_settings
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
CREATE TRIGGER public_revision_website_settings_delete AFTER DELETE ON website_settings
BEGIN UPDATE public_content_revision SET revision = revision + 1 WHERE id = 1; END;
