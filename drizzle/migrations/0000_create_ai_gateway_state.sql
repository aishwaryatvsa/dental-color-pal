CREATE TABLE public.ai_gateway_state (
  model text PRIMARY KEY,
  blocked boolean NOT NULL DEFAULT false,
  message text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.ai_gateway_state TO service_role;
ALTER TABLE public.ai_gateway_state ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.ai_gateway_state IS 'Server-only persisted terminal provider access blocks. Contains no clinical images or estimates. Access may be reset by an owner after provider access is restored.';