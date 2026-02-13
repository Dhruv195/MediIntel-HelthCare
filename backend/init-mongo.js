// MongoDB initialization script for Docker
db = db.getSiblingDB('mediintel');

// Create collections
db.createCollection('users');
db.createCollection('appointments');
db.createCollection('diagnosticreports');

// Create indexes for better performance
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ role: 1 });
db.appointments.createIndex({ patientId: 1 });
db.appointments.createIndex({ doctorId: 1 });
db.appointments.createIndex({ date: 1 });
db.diagnosticreports.createIndex({ patientId: 1 });
db.diagnosticreports.createIndex({ doctorId: 1 });
db.diagnosticreports.createIndex({ createdAt: 1 });

// Insert sample data for development
db.users.insertMany([
  {
    _id: ObjectId(),
    name: "Dr. John Smith",
    email: "doctor@mediintel.com",
    password: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj95Q3X5/q0O", // password123
    role: "doctor",
    age: 45,
    gender: "male",
    medicalHistory: [],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    name: "Jane Doe",
    email: "patient@mediintel.com", 
    password: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj95Q3X5/q0O", // password123
    role: "patient",
    age: 32,
    gender: "female",
    medicalHistory: ["Hypertension", "Diabetes Type 2"],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    name: "Admin User",
    email: "admin@mediintel.com",
    password: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj95Q3X5/q0O", // password123
    role: "admin",
    age: 35,
    gender: "male",
    medicalHistory: [],
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print("✅ MediIntel database initialized successfully!");
print("📊 Sample users created:");
print("   - Doctor: doctor@mediintel.com / password123");
print("   - Patient: patient@mediintel.com / password123");
print("   - Admin: admin@mediintel.com / password123");