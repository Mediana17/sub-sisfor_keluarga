-- MySQL schema for Sistem Informasi Keluarga Pegawai (Sub-Sisfor Keluarga)
-- Aligned with docs/PRD.md (Section 6) & BPJS/Penggajian requirements.

CREATE DATABASE IF NOT EXISTS sisfor_keluarga
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sisfor_keluarga;

-- Local/demo stand-in for the read-only Personalia source; the family app does not own this table.
CREATE TABLE IF NOT EXISTS employees (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nip VARCHAR(32) NOT NULL UNIQUE,
  nik VARCHAR(20) NULL,
  name VARCHAR(150) NOT NULL,
  gender ENUM('M', 'F') NOT NULL,
  birth_place VARCHAR(100) NOT NULL,
  birth_date DATE NOT NULL,
  current_marital_status ENUM('Single', 'Married', 'Divorced', 'Widowed') NOT NULL DEFAULT 'Single',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Stores family members only. Employee data is read from the Personalia source.
CREATE TABLE IF NOT EXISTS family_members (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL,
  family_code VARCHAR(32) NULL,
  nik VARCHAR(20) NULL,
  relation_type ENUM('Spouse', 'Child') NOT NULL,
  relation_label VARCHAR(50) NOT NULL DEFAULT 'Anggota Keluarga',
  name VARCHAR(150) NOT NULL,
  gender ENUM('M', 'F') NOT NULL DEFAULT 'M',
  birth_place VARCHAR(100) NOT NULL DEFAULT '',
  birth_date DATE NOT NULL,
  marital_status ENUM('Single', 'Married', 'Divorced', 'Widowed') NOT NULL DEFAULT 'Single',
  kk_number VARCHAR(32) NULL,
  marriage_cert_number VARCHAR(64) NULL,
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  event_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_family_members_employee
    FOREIGN KEY (employee_id) REFERENCES employees(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  INDEX idx_family_members_employee_status (employee_id, status)
);

CREATE TABLE IF NOT EXISTS family_change_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_id INT UNSIGNED NOT NULL,
  family_member_id INT UNSIGNED NULL,
  event_type ENUM('RegisterSelf', 'Marriage', 'ChildBirth', 'Divorce', 'MemberDeceased', 'MemberUpdated') NOT NULL,
  event_date DATE NOT NULL,
  summary TEXT NOT NULL,
  recorded_by VARCHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_family_change_logs_employee
    FOREIGN KEY (employee_id) REFERENCES employees(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_family_change_logs_member
    FOREIGN KEY (family_member_id) REFERENCES family_members(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  INDEX idx_family_change_logs_employee_created (employee_id, created_at)
);

CREATE TABLE IF NOT EXISTS internal_users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  role VARCHAR(64) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
