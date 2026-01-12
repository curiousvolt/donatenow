# DonateNow Backend Server

Express.js REST API with MongoDB for the DonateNow NGO donation system.

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or MongoDB Atlas)

## Setup

1. **Install dependencies**
```bash
npm install
```

2. **Configure environment**
Create a `.env` file with:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/donatenow
JWT_SECRET=your-secret-key
NODE_ENV=development
```

3. **Start MongoDB** (if running locally)
```bash
mongod
```

4. **Seed the database** (first time only)
```bash
npm run seed
```

This creates:
- Admin user: `admin@example.com` / `admin`
- Demo user: `user@example.com` / `user`
- Sample donations
- Campaign goal

5. **Start the server**
```bash
npm run dev
```

Server will run at `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (requires auth)

### Users
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user

### Donations
- `POST /api/donations` - Create donation
- `GET /api/donations` - Get donations (all for admin, own for user)
- `GET /api/donations/:id` - Get donation by ID
- `PUT /api/donations/:id/status` - Update donation status (admin only)
- `GET /api/donations/stats/summary` - Get donation statistics

### Campaign
- `GET /api/campaign/goal` - Get campaign goal
- `PUT /api/campaign/goal` - Update campaign goal (admin only)
- `GET /api/campaign/stats` - Get campaign statistics

## Scripts

- `npm run dev` - Start development server with auto-reload
- `npm run seed` - Seed database with initial data
- `npm run build` - Build for production
- `npm start` - Run production server
