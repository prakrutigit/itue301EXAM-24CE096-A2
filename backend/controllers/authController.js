const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const signToken = (customer) => {
  return jwt.sign(
    { id: customer._id.toString(), role: customer.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
};

const sanitizeCustomer = (customer) => ({
  id: customer._id,
  name: customer.name,
  email: customer.email,
  phone: customer.phone || '',
  role: customer.role,
});

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters long.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Role is ALWAYS forced to 'customer', ignoring any role sent by client
    const customerPayload = {
      name,
      email,
      password: hashedPassword,
      role: 'customer',
    };

    if (phone && String(phone).trim() !== '') {
      customerPayload.phone = String(phone).trim();
    }

    const customer = await Customer.create(customerPayload);
    const token = signToken(customer);

    return res.status(201).json({
      success: true,
      token,
      customer: sanitizeCustomer(customer),
    });
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const customer = await Customer.findOne({
      email: String(email).toLowerCase().trim(),
    }).select('+password');

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, customer.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signToken(customer);

    return res.status(200).json({
      success: true,
      token,
      customer: sanitizeCustomer(customer),
    });
  } catch (err) {
    return next(err);
  }
};
