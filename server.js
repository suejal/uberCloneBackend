const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? ["https://*.netlify.app", "https://*.herokuapp.com"]
      : "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
const corsOptions = {
  origin: process.env.NODE_ENV === 'production'
    ? ["https://*.netlify.app", "https://*.herokuapp.com"]
    : "http://localhost:3000",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
};

app.use(cors(corsOptions));
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/drivers', require('./routes/drivers'));
app.use('/api/rides', require('./routes/rides'));
app.use('/api/vehicles', require('./routes/vehicles'));

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/uber-clone', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.log('MongoDB connection error:', err));

// Socket.io for real-time features
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join driver to location-based room
  socket.on('join-driver', (location) => {
    socket.join(`drivers-${location.lat}-${location.lng}`);
    console.log(`Driver ${socket.id} joined location room`);
  });

  // Join rider to ride room
  socket.on('join-ride', (rideId) => {
    socket.join(`ride-${rideId}`);
    console.log(`User ${socket.id} joined ride ${rideId}`);
  });

  // Handle ride requests
  socket.on('request-ride', (rideData) => {
    // Broadcast to nearby drivers
    socket.broadcast.to(`drivers-${rideData.pickup.lat}-${rideData.pickup.lng}`).emit('new-ride-request', rideData);
  });

  // Handle ride acceptance
  socket.on('accept-ride', (rideData) => {
    socket.to(`ride-${rideData.rideId}`).emit('ride-accepted', rideData);
  });

  // Handle location updates
  socket.on('location-update', (data) => {
    socket.to(`ride-${data.rideId}`).emit('driver-location', data);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Basic route
app.get('/', (_, res) => {
  res.json({ message: 'Uber Clone API is running!' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
