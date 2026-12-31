-- Employee profiles belong to the read-only Personalia source, not family_members.
-- Audit rows are retained; the FK sets their family_member_id to NULL on deletion.
DELETE FROM family_members
WHERE relation_type = 'Employee';

ALTER TABLE family_members
  MODIFY COLUMN relation_type ENUM('Spouse', 'Child') NOT NULL;
