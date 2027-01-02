-- Brings the (empty) table back as migrations 000007 and 000009 left it.
CREATE TABLE public.store_domains (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    store_id     bigint NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    domain       character varying(253) NOT NULL,
    is_primary   boolean DEFAULT false NOT NULL,
    verified_at  timestamp with time zone,
    created_at   timestamp with time zone DEFAULT now() NOT NULL,
    verify_token character varying(64) DEFAULT '' NOT NULL,
    CONSTRAINT store_domains_domain_check CHECK (domain = lower(domain))
);
CREATE UNIQUE INDEX store_domains_domain_key ON public.store_domains (domain);
CREATE INDEX idx_store_domains_store_id ON public.store_domains (store_id);
CREATE UNIQUE INDEX store_domains_one_primary ON public.store_domains (store_id) WHERE is_primary;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_domains TO stockwise_app;
GRANT USAGE, SELECT ON SEQUENCE public.store_domains_id_seq TO stockwise_app;
