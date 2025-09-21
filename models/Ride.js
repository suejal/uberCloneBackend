const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema({
  rider: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    default: null
  },
  vehicleType: {
    type: String,
    required: true,
    enum: ['economy', 'premium', 'suv', 'luxury']
  },
  pickup: {
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true
      },
      coordinates: {
        type: [Number],
        required: true
      }
    },
    address: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  destination: {
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true
      },
      coordinates: {
        type: [Number],
        required: true
      }
    },
    address: {
      type: String,
      required: true
    }
  },
  status: {
    type: String,
    enum: ['requested', 'accepted', 'driver_arrived', 'in_progress', 'completed', 'cancelled'],
    default: 'requested'
  },
  fare: {
    baseFare: {
      type: Number,
      default: 0
    },
    distanceFare: {
      type: Number,
      default: 0
    },
    timeFare: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      default: 0
    }
  },
  distance: {
    type: Number,
    default: 0
  },
  duration: {
    estimated: {
      type: Number,
      default: 0
    },
    actual: {
      type: Number,
      default: 0
    }
  },
  route: {
    type: [Object],
    default: []
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'wallet'],
    default: 'cash'
  },
  rating: {
    riderRating: {
      type: Number,
      min: 1,
      max: 5
    },
    driverRating: {
      type: Number,
      min: 1,
      max: 5
    }
  },
  notes: {
    type: String,
    default: ''
  },
  timestamps: {
    requested: {
      type: Date,
      default: Date.now
    },
    accepted: Date,
    driverArrived: Date,
    started: Date,
    completed: Date,
    cancelled: Date
  }
}, {
  timestamps: true
});

// Indexes for geospatial queries
rideSchema.index({ 'pickup.location': '2dsphere' });
rideSchema.index({ 'destination.location': '2dsphere' });

module.exports = mongoose.model('Ride', rideSchema);
