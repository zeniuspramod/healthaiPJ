# Troubleshooting Guide

## Date: December 8, 2025

## Current Issues

### 1. "Tenant not found" Error

**Symptom**: When clicking "View Details" on a tenant, you get `{"error":"Tenant not found"}`

**Possible Causes**:
1. Database is empty or not seeded
2. The tenant ID in the URL doesn't exist in the database
3. Database connection issue

**Solutions**:

#### A. Seed the Database
```bash
cd super-admin-portal
npx prisma db seed
```

#### B. Check Database Connection
1. Verify `.env` file has correct `DATABASE_URL`
2. Test database connection:
```bash
npx prisma db pull
```

#### C. Check if Tenants Exist
```bash
npx prisma studio
```
This opens a GUI to view your database. Check if the `Tenant` table has any records.

#### D. Create a Test Tenant
If the database is empty, you can:
1. Use the "Create Tenant" button (once it's working)
2. Or manually insert via Prisma Studio
3. Or run the seed script

### 2. Create Tenant Dialog Not Opening

**Symptom**: Clicking "Create Tenant" button does nothing

**Possible Causes**:
1. JavaScript error in browser console
2. Dialog component not rendering
3. State management issue

**Solutions**:

#### A. Check Browser Console
1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for any red errors
4. Common errors to look for:
   - `useToast is not defined`
   - `Toaster is not defined`
   - React hydration errors
   - Component import errors

#### B. Verify Build
The build is successful, so the issue is likely runtime. Check:
```bash
# In super-admin-portal directory
npm run dev
```
Then check the browser console for errors.

#### C. Test Dialog State
Add a console.log to verify the button click is working:
```typescript
<Button
  onClick={() => {
    console.log('Create Tenant clicked')
    setIsCreateDialogOpen(true)
  }}
  className="bg-secondary hover:bg-secondary/90"
>
```

## Verification Steps

### 1. Database Setup
```bash
cd super-admin-portal

# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# Seed database
npx prisma db seed
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Check Browser Console
1. Open http://localhost:3000 (or your dev server URL)
2. Open DevTools (F12)
3. Go to Console tab
4. Look for any errors

### 4. Test Features
1. **Login**: Verify you can log in as super admin
2. **Tenants Page**: Check if tenants list loads
3. **Create Button**: Click and check console for errors
4. **View Details**: Click on a tenant (if any exist)

## Common Fixes

### Fix 1: Rebuild Shared Package
If you see import errors:
```bash
cd packages/shared
npm run build
cd ../../super-admin-portal
npm run dev
```

### Fix 2: Clear Next.js Cache
```bash
cd super-admin-portal
rm -rf .next
npm run dev
```

### Fix 3: Reinstall Dependencies
```bash
cd super-admin-portal
rm -rf node_modules
npm install
npm run dev
```

## Expected Behavior

### Create Tenant Dialog
1. Click "Create Tenant" button
2. Dialog should slide in from the right/center
3. Form fields should be visible
4. Can fill out and submit form
5. Success toast appears
6. Dialog closes
7. Tenant list refreshes

### View Tenant Details
1. Click "View Details" on any tenant
2. Navigate to `/tenants/[id]` page
3. See tenant overview cards
4. See tabbed interface with tenant details

## Debug Information

### Files to Check
1. **Browser Console** - Look for JavaScript errors
2. **Network Tab** - Check API responses
3. **Database** - Verify data exists
4. **Logs** - Check server logs for errors

### API Endpoints to Test
```bash
# List tenants
curl http://localhost:3000/api/tenants

# Get specific tenant (replace {id} with actual ID)
curl http://localhost:3000/api/tenants/{id}

# Check specialties
curl http://localhost:3000/api/specialties
```

## Next Steps

1. **Check browser console** for JavaScript errors
2. **Seed the database** if it's empty
3. **Verify API responses** in Network tab
4. **Test with a fresh browser session** (clear cache/cookies)
5. **Check server logs** for backend errors

## Contact Information

If issues persist:
1. Share browser console errors
2. Share network tab responses
3. Share server logs
4. Provide steps to reproduce

## Build Status
✅ Build successful
✅ All routes available
✅ Toaster component added
✅ withSuperAdminPage HOC applied
