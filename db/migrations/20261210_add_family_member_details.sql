ALTER TABLE family_members
  ADD COLUMN family_code VARCHAR(32) NULL AFTER employee_id,
  ADD COLUMN nik VARCHAR(20) NULL AFTER family_code,
  ADD COLUMN relation_label VARCHAR(50) NOT NULL DEFAULT 'Anggota Keluarga' AFTER relation_type,
  ADD COLUMN gender ENUM('M', 'F') NOT NULL DEFAULT 'M' AFTER name,
  ADD COLUMN birth_place VARCHAR(100) NOT NULL DEFAULT '' AFTER gender,
  ADD COLUMN marital_status ENUM('Single', 'Married', 'Divorced', 'Widowed') NOT NULL DEFAULT 'Single' AFTER birth_date,
  ADD COLUMN kk_number VARCHAR(32) NULL AFTER marital_status,
  ADD COLUMN marriage_cert_number VARCHAR(64) NULL AFTER kk_number;
