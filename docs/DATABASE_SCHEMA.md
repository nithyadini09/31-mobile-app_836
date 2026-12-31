# Database Schema – HomeSafe Checklist

**Engine:** SQLite (`expo-sqlite`)  
**Database File:** `homesafe_checklist.db`  
**Current Version:** `1` (managed via `PRAGMA user_version`)  
**Foreign Keys:** Enabled (`PRAGMA foreign_keys = ON;`)

## Tables

1. **Users**
   - `id` (TEXT PK), `full_name` (TEXT), `email` (TEXT UNIQUE), `password_hash` (TEXT, salted SHA-256 `salt:hash`), `created_at`, `updated_at`
2. **Households**
   - `id` (TEXT PK), `owner_id` (TEXT FK -> `Users.id`), `name`, `address`, `type`, `member_count`, `created_at`, `updated_at`
3. **HouseholdMembers**
   - `id` (TEXT PK), `household_id` (TEXT FK -> `Households.id`), `name`, `role`, `age_group`, `created_at`, `updated_at`
4. **SafetyCategories**
   - `id` (TEXT PK), `name` (TEXT UNIQUE), `description`, `icon`, `color`, `is_default`, `created_at`, `updated_at`
   - Seeded defaults: **Gas Safety**, **Electrical Safety**, **Fire Safety**, **Child Safety**
5. **ChecklistItems**
   - `id` (TEXT PK), `category_id` (TEXT FK -> `SafetyCategories.id`), `household_id` (TEXT FK -> `Households.id`), `title`, `description`, `frequency_days`, `priority`, `created_at`, `updated_at`
6. **InspectionRecords**
   - `id` (TEXT PK), `household_id` (TEXT FK -> `Households.id`), `checklist_item_id` (TEXT FK -> `ChecklistItems.id`), `category_id` (TEXT FK -> `SafetyCategories.id`), `inspector_id` (TEXT FK -> `Users.id`), `status`, `notes`, `inspected_at`, `created_at`, `updated_at`
7. **PhotoEvidence**
   - `id` (TEXT PK), `inspection_id` (TEXT FK -> `InspectionRecords.id`), `file_uri`, `caption`, `created_at`, `updated_at`
8. **Reminders**
   - `id` (TEXT PK), `household_id` (TEXT FK -> `Households.id`), `checklist_item_id` (TEXT FK -> `ChecklistItems.id`), `title`, `due_at`, `is_completed`, `created_at`, `updated_at`
9. **EmergencyContacts**
   - `id` (TEXT PK), `household_id` (TEXT FK -> `Households.id`), `name`, `relation`, `phone`, `is_primary`, `created_at`, `updated_at`
10. **Notifications**
    - `id` (TEXT PK), `user_id` (TEXT FK -> `Users.id`), `title`, `message`, `severity`, `is_read`, `created_at`, `updated_at`
11. **SafetyScoreHistory**
    - `id` (TEXT PK), `household_id` (TEXT FK -> `Households.id`), `score`, `recorded_at`, `created_at`, `updated_at`

## Indexes

- `idx_users_email` on `Users(email)`
- `idx_households_owner` on `Households(owner_id)`
- `idx_members_household` on `HouseholdMembers(household_id)`
- `idx_items_category` on `ChecklistItems(category_id)`
- `idx_inspections_household` on `InspectionRecords(household_id)`
- `idx_inspections_category` on `InspectionRecords(category_id)`
- `idx_reminders_household` on `Reminders(household_id)`
- `idx_notifications_user` on `Notifications(user_id)`
- `idx_score_household` on `SafetyScoreHistory(household_id)`
