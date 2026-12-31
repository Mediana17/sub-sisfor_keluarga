ALTER TABLE family_change_logs
  MODIFY COLUMN event_type ENUM(
    'RegisterSelf',
    'Marriage',
    'ChildBirth',
    'Divorce',
    'MemberDeceased',
    'MemberUpdated'
  ) NOT NULL,
  MODIFY COLUMN summary TEXT NOT NULL;
