ALTER TABLE "bank_statement_lines" ADD COLUMN "matched_journal_line_id" uuid REFERENCES "journal_entry_lines"("id") ON DELETE SET NULL;
