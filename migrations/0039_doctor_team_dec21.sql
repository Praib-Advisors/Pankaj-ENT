-- 21 Dec 2026: doctors supplied by the hospital (WhatsApp, with photographs).
--   Dr. Rishi Bhargav, Anaesthetist, M.D.; Dr. Kavita Sahu and Dr. Gargi Shukla, ENT doctors (Pankaj ENT team);
--   Dr. Sunny Kumar, Dental Surgeon. Dr. Ayush Agrawal stays hidden (draft), as the hospital asked earlier.
-- Qualifications, registration numbers and OPD timings were not supplied: those fields stay empty and the profiles do not take
-- online bookings (accepts_online_booking = 0) until the hospital confirms a schedule. Online booking stays with the Director.
INSERT OR IGNORE INTO doctors (id, slug, full_name, full_name_hi, designation, designation_hi, qualifications, languages, bio, bio_hi, profile_json, photo, photo_alt, accepts_online_booking, status, verification_note, sort_order)
VALUES
  ('doc-dr-rishi-bhargav', 'dr-rishi-bhargav', 'Dr. Rishi Bhargav', 'डॉ. ऋषि भार्गव', 'Anaesthetist', 'एनेस्थेटिस्ट (बेहोशी विशेषज्ञ)', 'M.D.', 'Hindi, English',
   'Dr. Rishi Bhargav is the anaesthetist at Pankaj ENT Hospital. He looks after anaesthesia and patient monitoring for ENT procedures in the operation theatre.',
   'डॉ. ऋषि भार्गव पंकज ईएनटी अस्पताल में एनेस्थेटिस्ट हैं। वे ऑपरेशन थिएटर में ईएनटी प्रक्रियाओं के दौरान बेहोशी और मरीज़ की निगरानी देखते हैं।',
   '{}', '/media/photo-dr-rishi-bhargav.webp', 'Dr. Rishi Bhargav, Anaesthetist', 0, 'active',
   'Name, role and photograph supplied by the hospital on 21 Dec 2026. Qualification (M.D.) supplied 21 Dec 2026. Registration and timings to be supplied.', 2),
  ('doc-dr-kavita-sahu', 'dr-kavita-sahu', 'Dr. Kavita Sahu', 'डॉ. कविता साहू', 'ENT Doctor, Pankaj ENT Team', 'ईएनटी डॉक्टर, पंकज ईएनटी टीम', '', 'Hindi, English',
   'Dr. Kavita Sahu is an ENT doctor in the Pankaj ENT Hospital team.',
   'डॉ. कविता साहू पंकज ईएनटी अस्पताल की टीम में ईएनटी डॉक्टर हैं।',
   '{}', '/media/photo-dr-kavita-sahu.webp', 'Dr. Kavita Sahu, ENT doctor', 0, 'active',
   'Name, role and photograph supplied by the hospital on 21 Dec 2026 (left in the team photograph). Qualifications, registration and timings to be supplied.', 3),
  ('doc-dr-gargi-shukla', 'dr-gargi-shukla', 'Dr. Gargi Shukla', 'डॉ. गार्गी शुक्ला', 'ENT Doctor, Pankaj ENT Team', 'ईएनटी डॉक्टर, पंकज ईएनटी टीम', '', 'Hindi, English',
   'Dr. Gargi Shukla is an ENT doctor in the Pankaj ENT Hospital team.',
   'डॉ. गार्गी शुक्ला पंकज ईएनटी अस्पताल की टीम में ईएनटी डॉक्टर हैं।',
   '{}', '/media/photo-dr-gargi-shukla.webp', 'Dr. Gargi Shukla, ENT doctor', 0, 'active',
   'Name, role and photograph supplied by the hospital on 21 Dec 2026 (right in the team photograph). Qualifications, registration and timings to be supplied.', 4);

INSERT OR IGNORE INTO doctors (id, slug, full_name, full_name_hi, designation, designation_hi, qualifications, languages, bio, bio_hi, profile_json, photo, photo_alt, accepts_online_booking, status, verification_note, sort_order)
VALUES
  ('doc-dr-sunny-kumar', 'dr-sunny-kumar', 'Dr. Sunny Kumar', 'डॉ. सनी कुमार', 'Dental Surgeon', 'डेंटल सर्जन', '', 'Hindi, English',
   'Dr. Sunny Kumar is the dental surgeon at Pankaj ENT Hospital and provides the hospital''s dental consultations and treatments.',
   'डॉ. सनी कुमार पंकज ईएनटी अस्पताल में डेंटल सर्जन हैं और अस्पताल में दाँतों की जाँच और इलाज करते हैं।',
   '{}', '/media/photo-dr-sunny-kumar.webp', 'Dr. Sunny Kumar, Dental Surgeon', 0, 'active',
   'Name, role (Dental Surgeon) and photographs supplied by the hospital on 21 Dec 2026. Qualifications, registration and timings to be supplied.', 2);

-- 21 Dec 2026: the hospital supplied a new operation theatre photograph; it replaces the earlier one at the same address.
UPDATE media_assets SET width = 1200, height = 1600, alt = 'Operation theatre with ceiling lights, a procedure chair, suction and anaesthesia equipment', alt_hi = 'सीलिंग लाइट, प्रोसीजर चेयर, सक्शन और एनेस्थीसिया उपकरण वाला ऑपरेशन थिएटर' WHERE url = '/media/photo-operation-theatre.webp';

-- Display order requested by the client (21 Dec 2026): male doctors first, then female doctors.
UPDATE doctors SET sort_order = CASE slug WHEN 'dr-pankaj-srivastava' THEN 0 WHEN 'dr-rishi-bhargav' THEN 1 WHEN 'dr-sunny-kumar' THEN 2 WHEN 'dr-kavita-sahu' THEN 3 WHEN 'dr-gargi-shukla' THEN 4 ELSE sort_order END;
