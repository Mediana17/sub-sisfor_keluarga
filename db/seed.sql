-- Sample seed data: 5 Pegawai (Personalia) + 5 Data Keluarga
-- Covers: 2 Belum Menikah (Laki-laki & Perempuan), Menikah, Cerai Hidup, Cerai Mati

USE sisfor_keluarga;

INSERT INTO employees (nip, nik, name, gender, birth_place, birth_date, current_marital_status)
VALUES
  ('P001', '1371010101800001', 'Udin', 'M', 'Padang', '1980-01-01', 'Married'),
  ('P002', '1371025204850002', 'Rina Marlina', 'F', 'Padang', '1985-04-12', 'Widowed'),
  ('P003', '1371032007960003', 'Budi Hartono', 'M', 'Bukittinggi', '1996-07-20', 'Single'),
  ('P004', '1371044511980004', 'Siti Rahma', 'F', 'Solok', '1998-11-05', 'Single'),
  ('P005', '1371051503830005', 'Hendra Wijaya', 'M', 'Padang', '1983-03-15', 'Divorced')
ON DUPLICATE KEY UPDATE
  nik = VALUES(nik),
  name = VALUES(name),
  gender = VALUES(gender),
  birth_place = VALUES(birth_place),
  birth_date = VALUES(birth_date),
  current_marital_status = VALUES(current_marital_status);

-- 5 data anggota keluarga (termasuk skenario Menikah, Anak, Cerai Hidup, dan Cerai Mati/Meninggal)
INSERT INTO family_members (
  employee_id, family_code, nik, relation_type, relation_label, name,
  gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status, event_date
)
SELECT e.id, 'Kel001', '1371014101820001', 'Spouse', 'Istri', 'Aminah',
       'F', 'Padang', '1982-01-01', 'Married', '1371010101100001', 'SN-2005-001', 'Active', '2005-06-12'
FROM employees e
WHERE e.nip = 'P001'
  AND NOT EXISTS (SELECT 1 FROM family_members fm WHERE fm.employee_id = e.id AND fm.family_code = 'Kel001');

INSERT INTO family_members (
  employee_id, family_code, nik, relation_type, relation_label, name,
  gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status, event_date
)
SELECT e.id, 'Kel002', '1371010101000002', 'Child', 'Anak ke 1', 'Bobby',
       'M', 'Padang', '2000-01-01', 'Single', '1371010101100001', NULL, 'Active', '2000-01-01'
FROM employees e
WHERE e.nip = 'P001'
  AND NOT EXISTS (SELECT 1 FROM family_members fm WHERE fm.employee_id = e.id AND fm.family_code = 'Kel002');

INSERT INTO family_members (
  employee_id, family_code, nik, relation_type, relation_label, name,
  gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status, event_date
)
SELECT e.id, 'Kel003', '1371021008820003', 'Spouse', 'Suami', 'Agus Salim',
       'M', 'Padang', '1982-08-10', 'Married', '1371020202120002', 'SN-2010-014', 'Active', '2010-05-15'
FROM employees e
WHERE e.nip = 'P002'
  AND NOT EXISTS (SELECT 1 FROM family_members fm WHERE fm.employee_id = e.id AND fm.family_code = 'Kel003');

INSERT INTO family_members (
  employee_id, family_code, nik, relation_type, relation_label, name,
  gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status, event_date
)
SELECT e.id, 'Kel004', '1371055509850004', 'Spouse', 'Istri', 'Dewi Anggraini',
       'F', 'Padang', '1985-09-15', 'Divorced', '1371050505110005', 'SN-2009-022', 'Inactive', '2021-11-10'
FROM employees e
WHERE e.nip = 'P005'
  AND NOT EXISTS (SELECT 1 FROM family_members fm WHERE fm.employee_id = e.id AND fm.family_code = 'Kel004');

INSERT INTO family_members (
  employee_id, family_code, nik, relation_type, relation_label, name,
  gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status, event_date
)
SELECT e.id, 'Kel005', '1371021403140005', 'Child', 'Anak ke 1', 'Nadia Putri',
       'F', 'Padang', '2014-03-14', 'Single', '1371020202120002', NULL, 'Inactive', '2023-07-02'
FROM employees e
WHERE e.nip = 'P002'
  AND NOT EXISTS (SELECT 1 FROM family_members fm WHERE fm.employee_id = e.id AND fm.family_code = 'Kel005');

-- Keep reruns aligned with the two recorded status-change scenarios.
UPDATE family_members fm
JOIN employees e ON e.id = fm.employee_id
SET fm.status = 'Inactive', fm.event_date = '2023-07-02'
WHERE e.nip = 'P002' AND fm.family_code = 'Kel003';

UPDATE family_members fm
JOIN employees e ON e.id = fm.employee_id
SET fm.status = 'Active', fm.event_date = '2014-03-14'
WHERE e.nip = 'P002' AND fm.family_code = 'Kel005';

INSERT INTO family_change_logs (
  employee_id, family_member_id, event_type, event_date, summary, recorded_by
)
SELECT e.id, fm.id, 'MemberDeceased', '2023-07-02',
       'Kematian pasangan: Agus Salim', 'seed'
FROM employees e
JOIN family_members fm ON fm.employee_id = e.id AND fm.family_code = 'Kel003'
WHERE e.nip = 'P002'
  AND NOT EXISTS (
    SELECT 1 FROM family_change_logs fcl
    WHERE fcl.family_member_id = fm.id AND fcl.event_type = 'MemberDeceased'
  );

INSERT INTO family_change_logs (
  employee_id, family_member_id, event_type, event_date, summary, recorded_by
)
SELECT e.id, fm.id, 'Divorce', '2021-11-10',
       'Perceraian dengan pasangan: Dewi Anggraini', 'seed'
FROM employees e
JOIN family_members fm ON fm.employee_id = e.id AND fm.family_code = 'Kel004'
WHERE e.nip = 'P005'
  AND NOT EXISTS (
    SELECT 1 FROM family_change_logs fcl
    WHERE fcl.family_member_id = fm.id AND fcl.event_type = 'Divorce'
  );
