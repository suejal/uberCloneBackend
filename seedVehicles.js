const mongoose = require('mongoose');
const Vehicle = require('./models/Vehicle');
require('dotenv').config();

const vehicles = [
  {
    type: 'economy',
    name: 'UberX',
    description: 'Affordable, everyday rides',
    capacity: 4,
    basePrice: 2.50,
    pricePerKm: 1.20,
    pricePerMinute: 0.25,
    image: '/images/uberx.png',
    features: ['Affordable', 'Reliable', 'Everyday rides']
  },
  {
    type: 'premium',
    name: 'Uber Comfort',
    description: 'Newer cars with extra legroom',
    capacity: 4,
    basePrice: 3.50,
    pricePerKm: 1.80,
    pricePerMinute: 0.35,
    image: '/images/comfort.png',
    features: ['Extra legroom', 'Newer cars', 'Quiet ride']
  },
  {
    type: 'suv',
    name: 'UberXL',
    description: 'Affordable rides for groups up to 6',
    capacity: 6,
    basePrice: 4.00,
    pricePerKm: 2.20,
    pricePerMinute: 0.45,
    image: '/images/uberxl.png',
    features: ['Seats 6', 'Extra space', 'Group rides']
  },
  {
    type: 'luxury',
    name: 'Uber Black',
    description: 'Premium rides in luxury cars',
    capacity: 4,
    basePrice: 8.00,
    pricePerKm: 3.50,
    pricePerMinute: 0.75,
    image: '/images/black.png',
    features: ['Luxury cars', 'Professional drivers', 'Premium experience']
  }
];

const seedVehicles = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/uber-clone');
    
    // Clear existing vehicles
    await Vehicle.deleteMany({});
    
    // Insert new vehicles
    await Vehicle.insertMany(vehicles);
    
    console.log('Vehicle types seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding vehicles:', error);
    process.exit(1);
  }
};

seedVehicles();
