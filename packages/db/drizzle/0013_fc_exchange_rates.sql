-- FC exchange rates: invoices and settlement
ALTER TABLE sales_invoices
  ADD COLUMN exchange_rate NUMERIC(20, 6) DEFAULT 1;

ALTER TABLE purchase_invoices
  ADD COLUMN exchange_rate NUMERIC(20, 6) DEFAULT 1;

ALTER TABLE receipts
  ADD COLUMN settlement_exchange_rate NUMERIC(20, 6);

ALTER TABLE payments
  ADD COLUMN settlement_exchange_rate NUMERIC(20, 6);
