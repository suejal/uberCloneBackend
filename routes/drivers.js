const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const Driver = require('../models/Driver');
const User = require('../models/User');
const router = express.Router();

// @desc    Register as driver
// @route   POST /api/drivers/register
// @access  Private
router.post('/register', protect, async (req, res) => {
  try {
    const {
      licenseNumber,
      vehicleType,
      vehicleDetails,
      documents
    } = req.body;

    // Check if user is already a driver
    const existingDriver = await Driver.findOne({ user: req.user.id });
    if (existingDriver) {
      return res.status(400).json({ message: 'User is already registered as a driver' });
    }

    // Update user role to driver
    await User.findByIdAndUpdate(req.user.id, { role: 'driver' });

    // Create driver profile
    const driver = await Driver.create({
      user: req.user.id,
      licenseNumber,
      vehicleType,
      vehicleDetails,
      documents
    });

    res.status(201).json(driver);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get driver profile
// @route   GET /api/drivers/profile
// @access  Private (Driver only)
router.get('/profile', protect, authorize('driver'), async (req, res) => {
  try {
    const driver = await Driver.findOne({ user: req.user.id }).populate('user', 'name email phone rating');
    
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    res.json(driver);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Update driver status (online/offline)
// @route   PUT /api/drivers/status
// @access  Private (Driver only)
router.put('/status', protect, authorize('driver'), async (req, res) => {
  try {
    const { isOnline, isAvailable } = req.body;

    const driver = await Driver.findOne({ user: req.user.id });
    
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    if (isOnline !== undefined) driver.isOnline = isOnline;
    if (isAvailable !== undefined) driver.isAvailable = isAvailable;

    await driver.save();

    res.json({ message: 'Driver status updated', driver });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Update driver location
// @route   PUT /api/drivers/location
// @access  Private (Driver only)
router.put('/location', protect, authorize('driver'), async (req, res) => {
  try {
    const { latitude, longitude, address } = req.body;

    const driver = await Driver.findOne({ user: req.user.id });
    
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    driver.currentLocation = {
      type: 'Point',
      coordinates: [longitude, latitude],
      address: address || driver.currentLocation.address
    };

    await driver.save();

    res.json({ message: 'Location updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Find nearby drivers
// @route   GET /api/drivers/nearby
// @access  Private
router.get('/nearby', protect, async (req, res) => {
  try {
    const { latitude, longitude, vehicleType, radius = 5000 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const query = {
      isOnline: true,
      isAvailable: true,
      isVerified: true,
      currentLocation: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: parseInt(radius)
        }
      }
    };

    if (vehicleType) {
      query.vehicleType = vehicleType;
    }

    const drivers = await Driver.find(query)
      .populate('user', 'name rating profilePicture')
      .limit(10);

    res.json(drivers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
