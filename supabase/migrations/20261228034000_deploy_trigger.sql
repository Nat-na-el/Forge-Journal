-- Trigger migration: the initial schema migration did not deploy on the
-- PR #11 merge, so this no-op migration re-triggers Deploy to production
-- to apply all pending migrations.
select 1;
