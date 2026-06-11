-- Add geolocation fields to profiles table for Karachi delivery system
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS last_known_lat float8,
ADD COLUMN IF NOT EXISTS last_known_lng float8;

COMMENT ON COLUMN profiles.last_known_lat IS 'Last captured latitude from browser geolocation at checkout';
COMMENT ON COLUMN profiles.last_known_lng IS 'Last captured longitude from browser geolocation at checkout';
