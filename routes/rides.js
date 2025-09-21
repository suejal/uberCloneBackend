const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const Ride = require('../models/Ride');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const router = express.Router();

// @desc    Request a ride
// @route   POST /api/rides/request
// @access  Private (Rider only)
router.post('/request', protect, authorize('rider'), async (req, res) => {
  try {
    const {
      vehicleType,
      pickup,
      destination,
      paymentMethod,
      notes
    } = req.body;

    // Get vehicle pricing
    const vehicle = await Vehicle.findOne({ type: vehicleType });
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle type not found' });
    }

    // Create ride request
    const ride = await Ride.create({
      rider: req.user.id,
      vehicleType,
      pickup: {
        location: {
          type: 'Point',
          coordinates: [pickup.longitude, pickup.latitude]
        },
        address: pickup.address
      },
      destination: {
        location: {
          type: 'Point',
          coordinates: [destination.longitude, destination.latitude]
        },
        address: destination.address
      },
      paymentMethod: paymentMethod || 'cash',
      notes: notes || ''
    });

    res.status(201).json(ride);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Accept a ride
// @route   PUT /api/rides/:id/accept
// @access  Private (Driver only)
router.put('/:id/accept', protect, authorize('driver'), async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride.status !== 'requested') {
      return res.status(400).json({ message: 'Ride is not available for acceptance' });
    }

    // Get driver profile
    const driver = await Driver.findOne({ user: req.user.id });
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    // Update ride
    ride.driver = driver._id;
    ride.status = 'accepted';
    ride.timestamps.accepted = new Date();

    await ride.save();

    // Update driver availability
    driver.isAvailable = false;
    await driver.save();

    res.json(ride);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Update ride status
// @route   PUT /api/rides/:id/status
// @access  Private (Driver only)
router.put('/:id/status', protect, authorize('driver'), async (req, res) => {
  try {
    const { status } = req.body;
    const ride = await Ride.findById(req.params.id);
    
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Verify driver owns this ride
    const driver = await Driver.findOne({ user: req.user.id });
    if (!driver || ride.driver.toString() !== driver._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this ride' });
    }

    ride.status = status;
    
    // Update timestamps
    switch (status) {
      case 'driver_arrived':
        ride.timestamps.driverArrived = new Date();
        break;
      case 'in_progress':
        ride.timestamps.started = new Date();
        break;
      case 'completed':
        ride.timestamps.completed = new Date();
        driver.isAvailable = true;
        await driver.save();
        break;
      case 'cancelled':
        ride.timestamps.cancelled = new Date();
        driver.isAvailable = true;
        await driver.save();
        break;
    }

    await ride.save();
    res.json(ride);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get user's rides
// @route   GET /api/rides/my-rides
// @access  Private
router.get('/my-rides', protect, async (req, res) => {
  try {
    let rides;
    
    if (req.user.role === 'rider') {
      rides = await Ride.find({ rider: req.user.id })
        .populate('driver', 'vehicleDetails rating')
        .sort({ createdAt: -1 });
    } else {
      const driver = await Driver.findOne({ user: req.user.id });
      rides = await Ride.find({ driver: driver._id })
        .populate('rider', 'name rating profilePicture')
        .sort({ createdAt: -1 });
    }

    res.json(rides);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get ride details
// @route   GET /api/rides/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('rider', 'name phone rating profilePicture')
      .populate('driver', 'vehicleDetails rating user')
      .populate('driver.user', 'name phone rating profilePicture');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    res.json(ride);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
