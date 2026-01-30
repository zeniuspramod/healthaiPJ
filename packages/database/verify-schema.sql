-- Verify new tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'doctor_schedules',
  'doctor_availabilities', 
  'appointment_slots',
  'appointment_payments',
  'payment_method_configs'
)
ORDER BY table_name;

-- Verify new columns in users table
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'users'
AND column_name IN ('consultationFee', 'slotDuration', 'bufferTime', 'maxDailyAppointments')
ORDER BY column_name;

-- Verify new columns in appointments table
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'appointments'
AND column_name IN ('slotId', 'paymentStatus', 'paymentRequired', 'bufferTimeAfter')
ORDER BY column_name;
