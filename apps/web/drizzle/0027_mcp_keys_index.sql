-- The packages and addresses an MCP server runs, as audit keys (see lib/audit.ts): indexed, so an audit does not read 100,000 rows.
CREATE OR REPLACE FUNCTION mcp_keys(j jsonb) RETURNS text[] LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  select coalesce(array_agg(k), '{}') from (
    select case p->>'registryType'
      when 'npm' then 'npm:' || lower(p->>'identifier')
      when 'pypi' then 'pypi:' || lower(replace(p->>'identifier', '_', '-'))
      when 'oci' then 'oci:' || regexp_replace(regexp_replace(lower(regexp_replace(p->>'identifier', '(:[^/:@]*)?(@sha256:.*)?$', '')), '^(index\.)?docker\.io/', ''), '^library/', '')
    end k from jsonb_array_elements(case when jsonb_typeof(j->'packages') = 'array' then j->'packages' else '[]' end) p
    union all
    select 'url:' || lower(regexp_replace(regexp_replace(r->>'url', '^https?://', ''), '/*([?#].*)?$', '')) from jsonb_array_elements(case when jsonb_typeof(j->'remotes') = 'array' then j->'remotes' else '[]' end) r
  ) x where k is not null and length(k) <= 320
$$;--> statement-breakpoint
SET LOCAL statement_timeout = '10min';--> statement-breakpoint
CREATE INDEX "items_mcp_keys" ON "items" USING gin (mcp_keys("server_json")) WHERE "type" = 'mcp' and "hidden_at" is null and "status" = 'active';
