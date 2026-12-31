export const DATABASE_NAME = 'homesafe_checklist.db';
export const CURRENT_DB_VERSION = 1;

export const INITIAL_CATEGORIES = [
  {
    id: 'cat_gas_safety',
    name: 'Gas Safety',
    description: 'Gas lines, regulators, stove connections, and leak detection.',
    icon: 'flame-outline',
    color: '#DC3545',
  },
  {
    id: 'cat_electrical_safety',
    name: 'Electrical Safety',
    description: 'Circuit breakers, earthing, outlets, and appliance wiring.',
    icon: 'flash-outline',
    color: '#F59E0B',
  },
  {
    id: 'cat_fire_safety',
    name: 'Fire Safety',
    description: 'Smoke detectors, fire extinguishers, and emergency exits.',
    icon: 'bonfire-outline',
    color: '#EA580C',
  },
  {
    id: 'cat_child_safety',
    name: 'Child Safety',
    description: 'Outlet covers, cabinet locks, window guards, and sharp edges.',
    icon: 'happy-outline',
    color: '#16A36A',
  },
];

export const CREATE_TABLES_SQL = `
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS Users (
    id TEXT PRIMARY KEY NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Households (
    id TEXT PRIMARY KEY NOT NULL,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    address TEXT DEFAULT '',
    type TEXT NOT NULL,
    member_count INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES Users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS HouseholdMembers (
    id TEXT PRIMARY KEY NOT NULL,
    household_id TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Member',
    age_group TEXT DEFAULT 'Adult',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (household_id) REFERENCES Households(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS SafetyCategories (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL UNIQUE,
    description TEXT DEFAULT '',
    icon TEXT DEFAULT 'shield-checkmark-outline',
    color TEXT DEFAULT '#142B4A',
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ChecklistItems (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT NOT NULL,
    household_id TEXT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    frequency_days INTEGER NOT NULL DEFAULT 30,
    priority TEXT NOT NULL DEFAULT 'Medium',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES SafetyCategories(id) ON DELETE CASCADE,
    FOREIGN KEY (household_id) REFERENCES Households(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS InspectionRecords (
    id TEXT PRIMARY KEY NOT NULL,
    household_id TEXT NOT NULL,
    checklist_item_id TEXT,
    category_id TEXT NOT NULL,
    inspector_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending',
    notes TEXT DEFAULT '',
    inspected_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (household_id) REFERENCES Households(id) ON DELETE CASCADE,
    FOREIGN KEY (checklist_item_id) REFERENCES ChecklistItems(id) ON DELETE SET NULL,
    FOREIGN KEY (category_id) REFERENCES SafetyCategories(id) ON DELETE CASCADE,
    FOREIGN KEY (inspector_id) REFERENCES Users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS PhotoEvidence (
    id TEXT PRIMARY KEY NOT NULL,
    inspection_id TEXT NOT NULL,
    file_uri TEXT NOT NULL,
    caption TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (inspection_id) REFERENCES InspectionRecords(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS Reminders (
    id TEXT PRIMARY KEY NOT NULL,
    household_id TEXT NOT NULL,
    checklist_item_id TEXT,
    title TEXT NOT NULL,
    due_at TEXT NOT NULL,
    is_completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (household_id) REFERENCES Households(id) ON DELETE CASCADE,
    FOREIGN KEY (checklist_item_id) REFERENCES ChecklistItems(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS EmergencyContacts (
    id TEXT PRIMARY KEY NOT NULL,
    household_id TEXT NOT NULL,
    name TEXT NOT NULL,
    relation TEXT DEFAULT '',
    phone TEXT NOT NULL,
    is_primary INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (household_id) REFERENCES Households(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS Notifications (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'Info',
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS SafetyScoreHistory (
    id TEXT PRIMARY KEY NOT NULL,
    household_id TEXT NOT NULL,
    score INTEGER NOT NULL,
    recorded_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (household_id) REFERENCES Households(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_users_email ON Users(email);
  CREATE INDEX IF NOT EXISTS idx_households_owner ON Households(owner_id);
  CREATE INDEX IF NOT EXISTS idx_members_household ON HouseholdMembers(household_id);
  CREATE INDEX IF NOT EXISTS idx_items_category ON ChecklistItems(category_id);
  CREATE INDEX IF NOT EXISTS idx_inspections_household ON InspectionRecords(household_id);
  CREATE INDEX IF NOT EXISTS idx_inspections_category ON InspectionRecords(category_id);
  CREATE INDEX IF NOT EXISTS idx_reminders_household ON Reminders(household_id);
  CREATE INDEX IF NOT EXISTS idx_notifications_user ON Notifications(user_id);
  CREATE INDEX IF NOT EXISTS idx_score_household ON SafetyScoreHistory(household_id);
`;
