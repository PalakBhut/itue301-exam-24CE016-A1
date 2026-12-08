const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'General Medicine',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Cardiology',
    consultationFee: 1200,
    isAvailable: true,
  },
  {
    name: 'Dr. Meera Nair',
    specialization: 'Dermatology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Mehta',
    specialization: 'Orthopedics',
    consultationFee: 1000,
    isAvailable: false,
  },
];

/**
 * Idempotent seed script for initial doctors and the clinic doctor login account.
 */
async function seedDatabase() {
  try {
    await connectDB();

    for (const docData of SEED_DOCTORS) {
      await Doctor.updateOne(
        { name: docData.name, specialization: docData.specialization },
        { $setOnInsert: docData },
        { upsert: true }
      );
    }
    console.log(`Doctors seed verified (${SEED_DOCTORS.length} records ensured).`);

    const doctorEmail = (process.env.SEED_DOCTOR_EMAIL || 'doctor@medislot.com')
      .toLowerCase()
      .trim();
    const doctorPassword = process.env.SEED_DOCTOR_PASSWORD || 'Doctor@123';
    const hashedPassword = await bcrypt.hash(doctorPassword, 10);

    await User.updateOne(
      { email: doctorEmail },
      {
        $setOnInsert: {
          name: 'Dr. Clinic Admin',
          email: doctorEmail,
          password: hashedPassword,
          phone: '9876543210',
          role: 'doctor',
        },
      },
      { upsert: true }
    );
    console.log(`Doctor login account verified (${doctorEmail}, role=doctor).`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedDatabase();
