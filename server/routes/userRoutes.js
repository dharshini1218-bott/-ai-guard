const express = require('express');
const { getAllPatients, getPatientById, getProfile, createPatient } = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { doctorOnly } = require('../middleware/role');

const router = express.Router();

router.use(authenticate);

router.get('/profile', getProfile);
router.get('/patients', doctorOnly, getAllPatients);
router.get('/patients/:id', doctorOnly, getPatientById);

router.post('/patients', doctorOnly, createPatient);


module.exports = router;