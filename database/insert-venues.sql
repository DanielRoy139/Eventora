-- Full seed script for pgAdmin — run on "eventora" database
-- Creates tables are handled by npm run db:setup first

-- Step 1: Ensure business exists
INSERT INTO businesses (user_id, business_name, business_type, city, area, verified, description)
SELECT 1, 'Royal Garden Marriage Hall', 'venue', 'Karachi', 'Gulshan-e-Iqbal', true, 'Premium venue'
WHERE NOT EXISTS (SELECT 1 FROM businesses WHERE business_type = 'venue');

-- Step 2: Insert 6 venues (only if empty)
INSERT INTO venues (business_id, name, venue_type, description, capacity, price_min, price_max, indoor, catering_included, decoration_included, city, area, latitude, longitude)
SELECT b.id, v.name, v.venue_type, v.description, v.capacity, v.price_min, v.price_max, v.indoor, v.catering_included, v.decoration_included, v.city, v.area, v.latitude, v.longitude
FROM businesses b
CROSS JOIN (VALUES
  ('Royal Garden Marriage Hall', 'Marriage Hall', 'Elegant marriage hall with crystal chandeliers.', 800, 450000, 850000, true, true, false, 'Karachi', 'Gulshan-e-Iqbal', 24.9207, 67.0822),
  ('Emerald Lawn & Events', 'Event Lawn', 'Sprawling outdoor lawn for grand weddings.', 1200, 600000, 1200000, false, false, false, 'Karachi', 'Scheme 33', 24.9500, 67.1000),
  ('Grand Ballroom Karachi', 'Ballroom', 'Luxurious ballroom with city views.', 500, 750000, 1500000, true, true, true, 'Karachi', 'Clifton', 24.8138, 67.0290),
  ('Sunset Farmhouse', 'Farmhouse', 'Charming farmhouse surrounded by greenery.', 400, 350000, 650000, false, false, false, 'Karachi', 'Super Highway', 24.9800, 67.1500),
  ('Pearl Banquet Complex', 'Banquet Hall', 'Modern banquet hall with flexible seating.', 600, 400000, 750000, true, true, false, 'Karachi', 'North Nazimabad', 24.9400, 67.0400),
  ('Skyline Rooftop Venue', 'Rooftop Venue', 'Rooftop venue with skyline views.', 300, 500000, 900000, false, false, true, 'Karachi', 'DHA Phase 6', 24.8000, 67.0500)
) AS v(name, venue_type, description, capacity, price_min, price_max, indoor, catering_included, decoration_included, city, area, latitude, longitude)
WHERE b.business_type = 'venue'
AND NOT EXISTS (SELECT 1 FROM venues LIMIT 1);

-- Step 3: Add images
INSERT INTO venue_images (venue_id, image_url, is_primary)
SELECT v.id, imgs.url, true
FROM venues v
JOIN (VALUES
  ('Royal Garden Marriage Hall', 'https://images.unsplash.com/photo-1519167758481-83f29da8c2f0?w=800&q=80'),
  ('Emerald Lawn & Events', 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800&q=80'),
  ('Grand Ballroom Karachi', 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?w=800&q=80'),
  ('Sunset Farmhouse', 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800&q=80'),
  ('Pearl Banquet Complex', 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=800&q=80'),
  ('Skyline Rooftop Venue', 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800&q=80')
) AS imgs(name, url) ON v.name = imgs.name
WHERE NOT EXISTS (SELECT 1 FROM venue_images LIMIT 1);

SELECT id, name, venue_type, city FROM venues;
