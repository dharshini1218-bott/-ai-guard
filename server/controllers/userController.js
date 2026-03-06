const User = require('../models/User');

const createPatient = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    // Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required.'
      });
    }

    // Only doctor allowed
    const doctor = await User.findById(req.userId);
    if (!doctor || doctor.role !== 'doctor') {
      return res.status(403).json({
        success: false,
        message: 'Only doctors can create patients.'
      });
    }

    // Check if patient already exists
    const existing = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Patient already exists.'
      });
    }

    // Create patient
    const patient = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password, // hashed automatically
      role: 'patient',
      phone: phone || '',
      doctor: doctor._id,
      assignedDoctor: doctor._id
    });

    res.status(201).json({
      success: true,
      message: 'Patient created successfully.',
      data: {
        patient: patient.toPublicJSON ? patient.toPublicJSON() : patient
      }
    });

  } catch (error) {
    next(error);
  }
};

const getAllPatients = async (req, res, next) => {
  try {
    // Only return patients assigned to this doctor
    const patients = await User.find({ role: 'patient', assignedDoctor: req.userId }).select('-password');
    res.json({ success: true, data: { patients } });
  } catch (error) {
    next(error);
  }
};

const getPatientById = async (req, res, next) => {
  try {
    const patient = await User.findOne({ _id: req.params.id, role: 'patient', assignedDoctor: req.userId }).select('-password');
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found or unauthorized.' });
    }
    res.json({ success: true, data: { patient } });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
};

module.exports = { createPatient, getAllPatients, getPatientById, getProfile };
