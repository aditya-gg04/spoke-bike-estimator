CREATE TABLE catalogue (
  variant_id text PRIMARY KEY,
  reference jsonb NOT NULL,
  active boolean NOT NULL DEFAULT true,
  CHECK ((reference->>'variantId' = variant_id) IS TRUE),
  CHECK (((reference->>'priceInr')::integer > 0) IS TRUE),
  CHECK ((reference->>'proxyFor' IS NULL) = (reference->>'proxyReason' IS NULL))
);
CREATE UNIQUE INDEX catalogue_selection ON catalogue
  ((reference->>'make'), (reference->>'model'), (reference->>'variant'), (reference->>'proxyFor')) NULLS NOT DISTINCT;

CREATE TABLE pricing_configs (
  version text PRIMARY KEY CHECK (length(trim(version)) > 0),
  rules jsonb NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION immutable_config() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Publish a new pricing version instead';
END $$;
CREATE TRIGGER immutable_config BEFORE UPDATE OR DELETE ON pricing_configs
  FOR EACH ROW EXECUTE FUNCTION immutable_config();

CREATE TABLE pricing_state (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  version text NOT NULL REFERENCES pricing_configs
);
CREATE TABLE estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope uuid NOT NULL,
  request_key uuid NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
  variant_id text NOT NULL REFERENCES catalogue,
  version text NOT NULL REFERENCES pricing_configs,
  input jsonb NOT NULL,
  result jsonb NOT NULL,
  UNIQUE (scope, request_key)
);
CREATE INDEX history_page ON estimates (scope, created_at DESC, id DESC);
CREATE INDEX estimate_expiry ON estimates (created_at);
CREATE TABLE seeds (name text PRIMARY KEY, digest text NOT NULL);
