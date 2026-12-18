-- Manual additive migration for existing instances.
-- Connect as the application schema owner and run this script once before deploying
-- the moderation-enabled forum-service. It only adds a visibility flag with a default
-- of 0 (visible) and does not update, copy, or delete persisted topics or comments.
ALTER TABLE FORUM_TOPIC ADD (BANNED NUMBER(1) DEFAULT 0 NOT NULL);
ALTER TABLE FORUM_COMMENT ADD (BANNED NUMBER(1) DEFAULT 0 NOT NULL);
