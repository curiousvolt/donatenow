# MongoDB Installation & Setup Guide

## MongoDB is Required!

Your application now uses MongoDB as the database. You need to install it before running the backend.

## Installation Options

### Option 1: MongoDB Atlas (Cloud - Recommended for Beginners)

**Pros:** Free tier, no local installation, accessible anywhere
**Cons:** Requires internet connection

**Steps:**
1. Go to [https://www.mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register)
2. Create a free account
3. Create a FREE cluster (M0 Sandbox)
4. Create a database user (username/password)
5. Add your IP address to IP Access List (or use `0.0.0.0/0` for allow all)
6. Click "Connect" → "Connect your application"
7. Copy the connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/`)
8. Update `d:\donatenow\server\.env`:
   ```
   MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/donatenow
   ```

### Option 2: Local MongoDB Installation

**Pros:** Works offline, full control
**Cons:** Requires installation and running service

#### Windows Installation:

1. **Download MongoDB Community Server**
   - Go to: [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
   - Select: Windows, Current version (latest)
   - Download the `.msi` installer

2. **Install MongoDB**
   - Run the installer
   - Choose "Complete" installation
   - Install MongoDB as a Service (recommended)
   - Install MongoDB Compass (optional GUI tool)

3. **Verify Installation**
   ```bash
   mongod --version
   ```
   Should show version number

4. **Start MongoDB** (if not running as service)
   ```bash
   # Create data directory first
   mkdir C:\data\db
   
   # Start MongoDB
   mongod
   ```

5. **Keep `.env` as is**
   ```
   MONGODB_URI=mongodb://localhost:27017/donatenow
   ```

---

## Next Steps After MongoDB is Ready

1. **Seed the database** (run once):
   ```bash
   cd d:\donatenow\server
   npm run seed
   ```

2. **Start backend server**:
   ```bash
   cd d:\donatenow\server
   npm run dev
   ```

3. **Start frontend** (new terminal):
   ```bash
   cd d:\donatenow
   npm run dev
   ```

---

## Quick Start (If you choose MongoDB Atlas)

1. Create account and cluster at mongodb.com/cloud/atlas
2. Get connection string
3. Update `d:\donatenow\server\.env` with your connection string
4. Run these commands:

```bash
# Terminal 1 - Backend
cd d:\donatenow\server
npm run seed
npm run dev

# Terminal 2 - Frontend
cd d:\donatenow
npm run dev
```

Visit `http://localhost:3000` and login with:
- **Admin**: `admin@example.com` / `admin`
- **User**: `user@example.com` / `user`

---

## Troubleshooting

**"Cannot connect to MongoDB"**
- Atlas: Check connection string, username/password, IP whitelist
- Local: Make sure `mongod` is running

**"Failed to seed database"**
- Check if MongoDB is running
- Verify connection string in `.env`
- Check server logs for specific errors
