ALTER TABLE workspaces
    ADD COLUMN tagline TEXT NOT NULL DEFAULT '' CHECK (char_length(tagline) <= 140),
    ADD COLUMN logo_color TEXT NOT NULL DEFAULT 'pink' CHECK (logo_color IN ('pink','orange','blue','purple','green'));
