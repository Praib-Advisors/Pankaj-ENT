-- The Specialities banner now shows the surgical team photograph, so the Head & Neck department card on the same page
-- uses the operation theatre photograph instead of a second crop of that team photo (Dec 2026).
UPDATE specialities SET image = '/media/photo-operation-theatre.webp' WHERE id = 'spec-head-neck';
