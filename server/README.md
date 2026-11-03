# Nalanda Concept School — Backend API Server
**SD EDUCATION • Official Student & Admin Portal Backend**

Built with **Node.js**, **Express**, and **MongoDB (Mongoose)** with **JWT Authentication** and **bcrypt** password hashing.

---

## 🏗️ Architecture & Database Collections

Matches the exact database schema:

```
school_portal/
│
├── users
│    ├── _id (ObjectId)
│    ├── username (e.g. aarav.sharma or admin@nalandaschool.edu)
│    ├── password_hash (bcrypt salted hash)
│    └── role ('student' | 'admin')
│
├── students
│    ├── user_id (ref: User)
│    ├── admission_number (e.g. NCS-2026-4891)
│    ├── name (e.g. Aarav Sharma)
│    ├── profile_photo
│    ├── class (e.g. Grade 5)
│    ├── section (e.g. Section A - Aryabhata Wing)
│    ├── roll_number (12)
│    ├── dob (14 Aug 2015)
│    ├── parent_details ({ father_name, mother_name, phone, email })
│    └── address
│
├── results
│    ├── student_id (NCS-2026-4891)
│    ├── examination (Term 1 Conceptual Assessment 2026)
│    ├── subjects ([ { name, max_marks, obtained_marks, grade } ])
│    ├── total_marks (600)
│    ├── obtained_marks (560)
│    └── percentage (93.33%)
│
├── fees
│    ├── student_id
│    ├── total_fee (₹ 36,000)
│    ├── paid_amount (₹ 27,000)
│    └── pending_amount (₹ 9,000)
│
├── payments
│    ├── student_id
│    ├── transaction_id (TXN-2026-89104)
│    ├── amount
│    ├── payment_date
│    └── status (Success)
│
└── attendance
     ├── student_id
     ├── date (Session 2026–27)
     ├── total_working_days (120)
     ├── days_present (114)
     └── percentage (95.0%)
```

---

## 🚀 Quick Start Guide

### 1. Install Dependencies
Dependencies are already pre-installed in `server/node_modules/`:
```bash
cd "Nalanda Concept School/server"
npm install
```

### 2. Configure Environment (`server/.env`)
Create or edit `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/school_portal?retryWrites=true&w=majority
JWT_SECRET=nalanda_concept_school_jwt_secret_key_2026
NODE_ENV=development
```
*(If you do not have MongoDB running yet, the server automatically runs in in-memory simulation mode so you can test all login and dashboard APIs immediately!)*

### 3. Seed Sample Database (Optional)
When connected to MongoDB, populate all sample student records with:
```bash
npm run seed
```

### 4. Start the Server
```bash
npm start
```
The server will boot on `http://localhost:5000`.

---

## 📡 API Endpoints

### 1. Auth: Sign In
- **URL**: `POST /api/auth/login`
- **Request Body**:
  ```json
  {
    "username": "NCS-2026-4891",
    "password": "student123",
    "role": "student"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "_id": "usr_001",
      "username": "aarav.sharma",
      "role": "student"
    },
    "student": {
      "admission_number": "NCS-2026-4891",
      "name": "Aarav Sharma",
      "class": "Grade 5"
    }
  }
  ```

### 2. Auth: Forgot Password
- **URL**: `POST /api/auth/forgot-password`
- **Request Body**:
  ```json
  { "identifier": "NCS-2026-4891" }
  ```

### 3. Student: Dashboard Details (Protected)
- **URL**: `GET /api/student/dashboard`
- **Header**: `Authorization: Bearer <token>`
- **Returns**: Full student profile, results, fees, payments, and attendance.

### 4. Health Check
- **URL**: `GET /api/health`
