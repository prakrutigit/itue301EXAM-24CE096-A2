require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedData = async () => {
  await connectDB();

  const hubs = [
    {
      name: 'Anand Central Hub',
      city: 'Anand',
      pincode: '388001',
      isOperational: true,
    },
    {
      name: 'Ahmedabad Airport Hub',
      city: 'Ahmedabad',
      pincode: '380001',
      isOperational: true,
    },
    {
      name: 'Vadodara South Hub',
      city: 'Vadodara',
      pincode: '390001',
      isOperational: false,
    },
    {
      name: 'Surat Ring Road Hub',
      city: 'Surat',
      pincode: '395002',
      isOperational: true,
    },
  ];

  for (const hub of hubs) {
    await Hub.findOneAndUpdate({ pincode: hub.pincode }, hub, {
      upsert: true,
      new: true,
      runValidators: true,
    });
  }

  const customerPassword = await bcrypt.hash('Customer@123', 10);
  await Customer.findOneAndUpdate(
    { email: 'customer@swiftparcel.in' },
    {
      name: 'Aarav Patel',
      email: 'customer@swiftparcel.in',
      password: customerPassword,
      phone: '9876543210',
      role: 'customer',
    },
    { upsert: true, new: true, runValidators: true }
  );

  const agentPassword = await bcrypt.hash('Agent@123', 10);
  await Customer.findOneAndUpdate(
    { email: 'agent@swiftparcel.in' },
    {
      name: 'Riya Shah',
      email: 'agent@swiftparcel.in',
      password: agentPassword,
      phone: '9876501234',
      role: 'agent',
    },
    { upsert: true, new: true, runValidators: true }
  );

  console.log('Seeded hubs (including 1 non-operational hub) + demo customer & agent accounts.');
  await mongoose.disconnect();
};

seedData().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
