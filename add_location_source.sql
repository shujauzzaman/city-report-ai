-- Records where a complaint's location came from: 'photo' (EXIF GPS), 'device' (browser geolocation) or 'manual' (typed address).
-- Run once in the Supabase SQL editor.
alter table complaints add column if not exists location_source text;
