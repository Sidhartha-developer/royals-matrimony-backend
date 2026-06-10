# 💍 Matrimony Backend API

Production-ready REST API for a Matrimony web application built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **Cloudinary**, and **Razorpay**.

---

## 🗂️ Folder Structure

```
matrimony-backend/
├── config/
│   ├── db.js               # MongoDB connection
│   ├── cloudinary.js       # Cloudinary config + storage engines
│   └── razorpay.js         # Razorpay instance
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── adminController.js
│   ├── packageController.js
│   ├── paymentController.js
│   ├── storyController.js
│   ├── blogController.js
│   ├── reviewController.js
│   └── searchController.js
├── middleware/
│   ├── auth.js             # JWT protect + token generator
│   ├── admin.js            # Role guards (adminOnly, premiumOnly)
│   ├── upload.js           # Multer + Cloudinary storage
│   └── errorHandler.js     # Global error handler + validator
├── models/
│   ├── User.js
│   ├── Package.js
│   ├── Payment.js
│   ├── HappyStory.js
│   ├── Blog.js
│   └── Review.js
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── adminRoutes.js
│   ├── packageRoutes.js
│   ├── paymentRoutes.js
│   ├── storyRoutes.js
│   ├── blogRoutes.js
│   ├── reviewRoutes.js
│   └── searchRoutes.js
├── scripts/
│   └── seedAdmin.js        # Seed admin + packages
├── server.js               # App entry point
├── .env.example
└── package.json
```

---

## ⚙️ Setup

### 1. Clone & Install

```bash
git clone <your-repo>
cd matrimony-backend
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Fill in all values in .env
```

### 3. Seed Admin & Default Packages

```bash
node scripts/seedAdmin.js
```

### 4. Run

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

---

## 🌐 API Reference

### Base URL
```
http://localhost:5000/api
```

---

### 🔐 Auth  `/api/auth`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/register` | Public | Register new user |
| POST | `/login` | Public | Login & get JWT |
| POST | `/logout` | Private | Clear auth cookie |
| GET | `/me` | Private | Get current user |
| PUT | `/change-password` | Private | Change password |

**Register Body:**
```json
{
  "name": "Ravi Kumar",
  "email": "ravi@example.com",
  "mobile": "9876543210",
  "password": "Test@1234",
  "gender": "male",
  "age": 28,
  "religion": "Hindu"
}
```

**Login Body:**
```json
{
  "email": "ravi@example.com",
  "password": "Test@1234"
}
```

---

### 👤 Users  `/api/users`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/profile` | Private | Get own profile |
| PUT | `/profile` | Private | Update own profile |
| POST | `/upload-images` | Private | Upload profile images |
| DELETE | `/images/:publicId` | Private | Delete a profile image |
| GET | `/:id` | Private | View another user's profile |

**Upload Images:**  `multipart/form-data` with field name `images` (max 10 files, 5MB each)

---

### 🛡️ Admin  `/api/admin`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/dashboard` | Admin | Stats overview |
| GET | `/users` | Admin | All users (paginated, filterable) |
| GET | `/users/:id` | Admin | User detail + payment history |
| PATCH | `/users/:id/approve` | Admin | Approve user |
| PATCH | `/users/:id/reject` | Admin | Reject user |
| PATCH | `/users/:id/toggle-active` | Admin | Activate/deactivate |
| DELETE | `/users/:id` | Admin | Delete user |
| POST | `/packages` | Admin | Create package |
| PUT | `/packages/:id` | Admin | Update package |
| DELETE | `/packages/:id` | Admin | Deactivate package |
| GET | `/payments` | Admin | All payments |
| POST | `/stories` | Admin | Add happy story |
| PUT | `/stories/:id` | Admin | Update story |
| DELETE | `/stories/:id` | Admin | Delete story |
| POST | `/blogs` | Admin | Create blog |
| PUT | `/blogs/:id` | Admin | Update blog |
| DELETE | `/blogs/:id` | Admin | Delete blog |
| POST | `/reviews` | Admin | Add review |
| PUT | `/reviews/:id` | Admin | Update review |
| DELETE | `/reviews/:id` | Admin | Delete review |

**Query Params for GET /admin/users:**
```
?page=1&limit=20&gender=male&isApproved=false&isPremium=true&search=ravi
```

---

### 💎 Packages  `/api/packages`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | Public | All active packages |
| GET | `/:id` | Public | Single package |

---

### 💳 Payments  `/api/payments`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/create-order` | Private | Create Razorpay order |
| POST | `/verify` | Private | Verify payment & activate premium |
| GET | `/my-payments` | Private | My payment history |

**Create Order Body:**
```json
{ "packageId": "<mongo_id>" }
```

**Verify Payment Body:**
```json
{
  "razorpay_order_id": "order_xxx",
  "razorpay_payment_id": "pay_xxx",
  "razorpay_signature": "signature_xxx"
}
```

#### Razorpay Frontend Flow
```javascript
const options = {
  key: response.keyId,
  amount: response.order.amount,
  currency: response.order.currency,
  order_id: response.order.id,
  prefill: response.prefill,
  handler: async (paymentResult) => {
    // Call POST /api/payments/verify with paymentResult
    await axios.post('/api/payments/verify', paymentResult);
  }
};
const rzp = new Razorpay(options);
rzp.open();
```

---

### ❤️ Happy Stories  `/api/stories`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | Public | All stories (paginated) |
| GET | `/:id` | Public | Single story |

---

### 📰 Blogs  `/api/blogs`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | Public | All blogs |
| GET | `/id/:id` | Public | Blog by ID |
| GET | `/:slug` | Public | Blog by slug |

---

### ⭐ Reviews  `/api/reviews`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | Public | All reviews + avg rating |

---

### 🔍 Search  `/api/search`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/filters` | Public | Available filter options |
| GET | `/` | Private | Search profiles |

**Search Query Params:**
```
?gender=female&ageMin=22&ageMax=30&religion=Hindu
&city=Hyderabad&state=Telangana&isPremium=true
&maritalStatus=never_married&profession=Engineer
&search=software&sortBy=age&order=asc&page=1&limit=12
```

---

## 🔑 Authentication

Pass the JWT token in the `Authorization` header:

```
Authorization: Bearer <your_token>
```

Or it is automatically sent via the `token` HttpOnly cookie.

---

## 🛡️ Security Features

- **Helmet** — Secure HTTP headers
- **Rate limiting** — 200 req/15min globally, 20 req/15min for auth
- **bcryptjs** — Passwords hashed with 12 salt rounds
- **JWT** — Signed tokens with expiry
- **CORS** — Configurable origin whitelist
- **Razorpay HMAC** — Payment signature verification
- **Input validation** — express-validator on all auth endpoints
- **Role guards** — `protect`, `adminOnly`, `premiumOnly` middleware
- **Graceful shutdown** — SIGTERM/SIGINT handlers

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| express | Web framework |
| mongoose | MongoDB ODM |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT auth |
| cloudinary | Image CDN |
| multer-storage-cloudinary | Multer + Cloudinary adapter |
| razorpay | Payment gateway |
| express-validator | Input validation |
| helmet | Security headers |
| express-rate-limit | Rate limiting |
| morgan | HTTP request logger |
| cors | Cross-origin support |
| dotenv | Environment variables |
| cookie-parser | Cookie parsing |

---

## 🚀 Production Deployment Checklist

- [ ] Set `NODE_ENV=production` in environment
- [ ] Set strong `JWT_SECRET` (32+ random chars)
- [ ] Configure `ALLOWED_ORIGINS` with your frontend domain
- [ ] Enable MongoDB Atlas IP whitelist
- [ ] Set Razorpay live keys
- [ ] Configure Cloudinary with proper upload presets
- [ ] Use PM2 or a process manager
- [ ] Set up HTTPS (SSL/TLS)
- [ ] Configure log rotation for Morgan logs
- [ ] Run `node scripts/seedAdmin.js` once on fresh DB

---

## 📄 License
MIT
