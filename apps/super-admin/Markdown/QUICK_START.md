# Super Admin Portal - Quick Start

## 🚀 Get Started in 3 Steps

### 1. Setup Database

**Windows:**
```powershell
.\scripts\setup-db.ps1
```

**Linux/Mac:**
```bash
chmod +x scripts/setup-db.sh && ./scripts/setup-db.sh
```

### 2. Start Development Server

```bash
npm run dev
```

### 3. Login

Open http://localhost:3000

**Email:** `admin@healthai.com`  
**Password:** `SuperAdmin123!`

⚠️ **Change password after first login!**

---

## 📋 Common Commands

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run start            # Start production server

# Database
npm run db:seed          # Seed database
npm run db:reset         # Reset & reseed (⚠️ deletes data!)
npx prisma studio        # Open database GUI
npx prisma migrate dev   # Create new migration

# Testing
npm test                 # Run tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report

# Code Quality
npm run lint             # Lint code
npm run format           # Format code
```

---

## 🔑 Default Credentials

| Field    | Value                  |
|----------|------------------------|
| Email    | admin@healthai.com     |
| Password | SuperAdmin123!         |
| Role     | super_admin            |

---

## 📦 What's Included

After seeding:
- ✅ 1 Super Admin user
- ✅ 8 Medical specialties
- ✅ 10 License types
- ✅ 4 Integration templates

---

## 🆘 Troubleshooting

**Database connection failed?**
```bash
# Check .env file has DATABASE_URL
cat .env | grep DATABASE_URL
```

**Prisma errors?**
```bash
npx prisma generate
```

**Need fresh start?**
```bash
npm run db:reset
```

---

## 📚 Documentation

- `DATABASE_SETUP.md` - Full setup guide
- `SEED_SUMMARY.md` - Seed file details
- `FIX_SUMMARY.md` - Recent updates
- `prisma/README.md` - Database docs

---

## 🎯 Next Steps

1. ✅ Setup database
2. ✅ Start server
3. ✅ Login
4. 🔒 Change password
5. 🏥 Create first tenant
6. 📝 Configure licenses
7. 🔌 Setup integrations

---

## 💡 Tips

- Use Prisma Studio to view data: `npx prisma studio`
- Check logs for errors: `tail -f .next/trace`
- Reset database if needed: `npm run db:reset`
- Keep credentials secure in production!

---

**Ready to go!** 🎉
