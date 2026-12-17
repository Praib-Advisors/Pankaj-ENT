-- Dec 2026: the client asked that Dr Ayush Agrawal is not shown anywhere. His record stays a draft (never public);
-- the photograph file is removed from the website, so the draft no longer points to it.
UPDATE doctors SET photo = NULL WHERE slug = 'dr-ayush-agrawal' AND status = 'draft';
