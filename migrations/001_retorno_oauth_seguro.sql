-- Conserva los registros existentes. NULL identifica el flujo anterior.
BEGIN;
ALTER TABLE authentication.oauth_state
    ADD COLUMN IF NOT EXISTS plataforma text,
    ADD COLUMN IF NOT EXISTS desafio text;
ALTER TABLE authentication.codigo_oauth
    ADD COLUMN IF NOT EXISTS desafio text;
ALTER TABLE authentication.verificacion_oauth
    ADD COLUMN IF NOT EXISTS desafio text;
COMMIT;
