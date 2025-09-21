const express = require('express');
const Vehicle = require('../models/Vehicle');
const router = express.Router();

// @desc    Get all vehicle types
// @route   GET /api/vehicles
// @access  Public
router.get('/', async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ isActive: true });
    res.json(vehicles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get vehicle by type
// @route   GET /api/vehicles/:type
// @access  Public
router.get('/:type', async (req, res) => {
  try {
    const vehicle = await Vehicle.findOne({ 
      type: req.params.type, 
      isActive: true 
    });
    
    if (vehicle) {
      res.json(vehicle);
    } else {
      res.status(404).json({ message: 'Vehicle type not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Calculate fare estimate
// @route   POST /api/vehicles/fare-estimate
// @access  Public
router.post('/fare-estimate', async (req, res) => {
  try {
    const { vehicleType, distance, duration } = req.body;

    const vehicle = await Vehicle.findOne({ 
      type: vehicleType, 
      isActive: true 
    });

    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle type not found' });
    }

    // Calculate fare
    const baseFare = vehicle.basePrice;
    const distanceFare = distance * vehicle.pricePerKm;
    const timeFare = (duration / 60) * vehicle.pricePerMinute; // duration in seconds
    const total = baseFare + distanceFare + timeFare;

    res.json({
      vehicleType: vehicle.type,
      vehicleName: vehicle.name,
      baseFare,
      distanceFare,
      timeFare,
      total: Math.round(total * 100) / 100, // Round to 2 decimal places
      estimatedTime: Math.round(duration / 60) // in minutes
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
