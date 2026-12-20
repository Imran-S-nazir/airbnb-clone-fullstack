const express = require('express');
const {
  createBooking,
  getMyBookings,
  getHostBookings,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', authorize('guest'), createBooking);
router.get('/my', authorize('guest'), getMyBookings);
router.get('/host', authorize('host'), getHostBookings);
router.delete('/:id', authorize('guest'), cancelBooking);

module.exports = router;