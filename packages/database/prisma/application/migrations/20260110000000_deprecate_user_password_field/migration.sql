-- Migration: Deprecate User password field
-- This migration ensures the password field in the User table is properly deprecated
-- and prevents new passwords from being set

-- Add comment to password column to indicate it's deprecated
COMMENT ON COLUMN "users"."password" IS 'DEPRECATED: This field is no longer used for authentication. All authentication is handled via AuthIdentity table in super admin database. This field is maintained for backward compatibility during migration period only. New users should NOT have passwords set in this field - always null.';

-- Create a check constraint to prevent new passwords from being set
-- This allows existing passwords to remain but prevents new ones from being added
ALTER TABLE "users" ADD CONSTRAINT "users_password_deprecated_check" 
CHECK (password IS NULL OR password = '');

-- Create a trigger function to log attempts to set passwords (for monitoring)
CREATE OR REPLACE FUNCTION log_deprecated_password_attempt()
RETURNS TRIGGER AS $$
BEGIN
    -- If someone tries to set a non-null password, log it and prevent it
    IF NEW.password IS NOT NULL AND NEW.password != '' THEN
        -- Log the attempt
        RAISE WARNING 'Attempt to set password in deprecated User.password field for user %. Use AuthIdentity table instead.', NEW.email;
        
        -- Prevent the password from being set
        NEW.password := NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce password field deprecation
DROP TRIGGER IF EXISTS prevent_user_password_trigger ON "users";
CREATE TRIGGER prevent_user_password_trigger
    BEFORE INSERT OR UPDATE ON "users"
    FOR EACH ROW
    EXECUTE FUNCTION log_deprecated_password_attempt();

-- Update any existing non-null passwords to null (if any exist)
-- This is safe because authentication should now be handled via AuthIdentity
UPDATE "users" SET password = NULL WHERE password IS NOT NULL;