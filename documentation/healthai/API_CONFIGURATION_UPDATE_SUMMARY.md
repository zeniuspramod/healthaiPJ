# API Routes Platform Configuration Update Summary

## Task 7.3: Update API routes for platform configuration system

### Overview
Updated API routes to use platform configuration system instead of hardcoded values, implemented consistent error handling and response formats, and integrated with platform logging system.

### Changes Made

#### 1. Created Platform API Utilities (`lib/utils/api-utils.ts`)

**New utility functions for:**
- **Configuration Management**: `getApiConfig()` - Centralized configuration with tenant-specific overrides
- **Logging**: `logError()`, `logInfo()` - Standardized logging with platform audit service integration
- **Error Handling**: `createErrorResponse()`, `createSuccessResponse()` - Consistent response formats
- **Validation**: `validateFileUpload()`, `getPaginationParams()` - Platform-aware validation
- **Request Context**: `getRequestContext()`, `createLogContext()` - Request tracking for audit logs
- **Environment Config**: `getEnvironmentConfig()` - Centralized environment variable management

**Key Features:**
- Replaces hardcoded values with configurable constants
- Integrates with platform `TenantConfigService` and `AuditService`
- Provides fallback defaults when platform config is unavailable
- Standardizes error and success response formats
- Enables comprehensive audit logging for all API operations

#### 2. Updated API Routes

**Routes Updated:**
1. **Pharmacy Sales** (`app/api/pharmacy/sales/route.ts`)
   - Replaced hardcoded tax rate (0.05) with platform configuration
   - Added comprehensive logging for sale creation and errors
   - Standardized error responses

2. **Laboratory Results Upload** (`app/api/laboratory/results/upload/route.ts`)
   - Replaced hardcoded file validation with platform configuration
   - Added audit logging for file uploads and deletions
   - Improved error handling with detailed validation messages

3. **Razorpay Payment Orders** (`app/api/payments/razorpay/create-order/route.ts`)
   - Replaced hardcoded environment variables with platform configuration
   - Added logging for payment order creation and errors
   - Improved error handling for Razorpay API failures

4. **Subscription Plans** (`app/api/subscription-plans/route.ts`)
   - Replaced hardcoded Super Admin API configuration with platform config
   - Added logging for plan fetching operations
   - Standardized response formats

5. **Tenant Registration** (`app/api/register-tenant/route.ts`)
   - Updated to use platform configuration for Super Admin API
   - Enhanced error logging with detailed context
   - Improved error response handling

6. **Clinical Records Doctors** (`app/api/clinical/records/doctors/route.ts`)
   - Added comprehensive logging and error handling
   - Standardized response format

### Configuration Improvements

#### Replaced Hardcoded Values:
- **Tax Rate**: `0.05` → `config.defaultTaxRate`
- **File Size Limits**: `10 * 1024 * 1024` → `config.maxFileSize`
- **File Types**: Hardcoded array → `config.allowedFileTypes`
- **Pagination**: Hardcoded limits → `config.defaultPageSize`, `config.maxPageSize`
- **API URLs**: Environment variables → `envConfig.superAdminApiUrl`
- **API Keys**: Environment variables → `envConfig.superAdminApiKey`, `envConfig.razorpayApiKey`

#### Enhanced Error Handling:
- **Consistent Format**: All errors now use standardized response structure
- **Error Codes**: Added specific error codes for different failure types
- **Detailed Context**: Error responses include timestamps and additional context
- **Audit Logging**: All errors are logged to platform audit service

#### Improved Logging:
- **Structured Logging**: Consistent log format with context information
- **Audit Integration**: Important operations logged to platform audit service
- **Request Tracking**: IP address and user agent captured for audit trails
- **Performance Monitoring**: Operation timing and success/failure tracking

### Benefits

1. **Maintainability**: Centralized configuration management
2. **Consistency**: Standardized error handling and response formats
3. **Observability**: Comprehensive logging and audit trails
4. **Flexibility**: Tenant-specific configuration overrides
5. **Security**: Proper handling of sensitive configuration data
6. **Compliance**: Audit logging for regulatory requirements

### Requirements Satisfied

- **3.4**: Replace hardcoded references with platform configuration ✅
- **3.5**: Ensure consistent error handling and response formats ✅
- **Platform Logging**: Update logging to use platform logging system ✅

### Testing

- Created and ran configuration validation tests
- Verified API utility functions work correctly
- Confirmed environment configuration loading
- Tested error and success response formats

### Next Steps

The updated API routes now use platform configuration and logging systems. The changes are backward compatible and will gracefully fall back to default values if platform configuration is unavailable.

All API routes now follow consistent patterns for:
- Configuration management
- Error handling
- Logging and audit trails
- Response formatting
- Request context tracking