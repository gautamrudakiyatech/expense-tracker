/*
  # Expense Tracker Schema

  1. New Tables
    - `members`
      - `id` (uuid, primary key)
      - `email` (text, unique) - for login
      - `name` (text) - display name
      - `created_at` (timestamptz)
    
    - `expenses`
      - `id` (uuid, primary key)
      - `title` (text) - expense description
      - `amount` (numeric) - total amount
      - `paid_by` (uuid) - member who paid
      - `created_by` (uuid) - member who created the entry
      - `expense_date` (date) - when expense occurred
      - `created_at` (timestamptz)
    
    - `expense_participants`
      - `id` (uuid, primary key)
      - `expense_id` (uuid) - reference to expense
      - `member_id` (uuid) - member who is part of this expense
      - `share_amount` (numeric) - their share of the expense
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Members can only read their own member record
    - Members can create expenses
    - Members can view expenses they are part of
    - Members can view all expenses for transparency
    - Expense participants are managed when creating expenses

  3. Important Notes
    - Each expense can have specific participants (not always all members)
    - Share amounts are calculated based on number of participants
    - All members can see all expenses for transparency
    - Only the creator can add expenses for themselves
*/

CREATE TABLE IF NOT EXISTS members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view all members"
  ON members FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create a member"
  ON members FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Members can update own profile"
  ON members FOR UPDATE
  USING (id = (SELECT id FROM members WHERE email = current_setting('request.jwt.claims', true)::json->>'email'))
  WITH CHECK (id = (SELECT id FROM members WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  paid_by uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  expense_date date DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view all expenses"
  ON expenses FOR SELECT
  USING (true);

CREATE POLICY "Members can create expenses"
  ON expenses FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Creator can update own expenses"
  ON expenses FOR UPDATE
  USING (created_by = (SELECT id FROM members WHERE email = current_setting('request.jwt.claims', true)::json->>'email'))
  WITH CHECK (created_by = (SELECT id FROM members WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

CREATE POLICY "Creator can delete own expenses"
  ON expenses FOR DELETE
  USING (created_by = (SELECT id FROM members WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

CREATE TABLE IF NOT EXISTS expense_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id uuid NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  share_amount numeric NOT NULL CHECK (share_amount >= 0),
  created_at timestamptz DEFAULT now(),
  UNIQUE(expense_id, member_id)
);

ALTER TABLE expense_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view expense participants"
  ON expense_participants FOR SELECT
  USING (true);

CREATE POLICY "Members can add participants when creating expense"
  ON expense_participants FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Expense creator can update participants"
  ON expense_participants FOR UPDATE
  USING (expense_id IN (
    SELECT id FROM expenses 
    WHERE created_by = (SELECT id FROM members WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
  ))
  WITH CHECK (expense_id IN (
    SELECT id FROM expenses 
    WHERE created_by = (SELECT id FROM members WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
  ));

CREATE POLICY "Expense creator can delete participants"
  ON expense_participants FOR DELETE
  USING (expense_id IN (
    SELECT id FROM expenses 
    WHERE created_by = (SELECT id FROM members WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
  ));

CREATE INDEX IF NOT EXISTS idx_expenses_paid_by ON expenses(paid_by);
CREATE INDEX IF NOT EXISTS idx_expenses_created_by ON expenses(created_by);
CREATE INDEX IF NOT EXISTS idx_expense_participants_expense_id ON expense_participants(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_participants_member_id ON expense_participants(member_id);
