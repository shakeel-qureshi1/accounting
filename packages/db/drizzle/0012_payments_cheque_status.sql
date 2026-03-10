-- Cheque status and cleared-at for AP payments (when payment_method = 'cheque')
ALTER TABLE payments
  ADD COLUMN cheque_status VARCHAR(20),
  ADD COLUMN cheque_cleared_at TIMESTAMPTZ;

UPDATE payments SET cheque_status = 'issued' WHERE payment_method = 'cheque';
