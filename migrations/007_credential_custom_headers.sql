-- 007: Optional custom HTTP headers per managed provider credential.
-- Additive and reversible: nullable JSON object of header key-value pairs.
ALTER TABLE provider_credentials ADD COLUMN custom_headers_json TEXT;
