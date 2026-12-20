const Booking = require('../models/Booking');
const Listing = require('../models/Listing');

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const parseDate = (value) => {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
};

const getToday = () => parseDate(new Date().toISOString().slice(0, 10));

const createBooking = async (req, res) => {
  const { listingId, checkIn, checkOut, guests } = req.body || {};
  const checkInDate = parseDate(checkIn);
  const checkOutDate = parseDate(checkOut);

  if (!listingId || !checkInDate || !checkOutDate) {
    return res
      .status(400)
      .json({ message: 'listingId, checkIn and checkOut (YYYY-MM-DD) are required' });
  }
  if (checkInDate < getToday()) {
    return res.status(400).json({ message: 'Check-in date cannot be in the past' });
  }
  if (checkOutDate <= checkInDate) {
    return res.status(400).json({ message: 'Check-out must be after check-in' });
  }
  if (!Number.isInteger(guests) || guests < 1) {
    return res.status(400).json({ message: 'Guests must be a whole number of at least 1' });
  }

  const listing = await Listing.findById(listingId);
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }
  if (guests > listing.maxGuests) {
    return res
      .status(400)
      .json({ message: `This listing allows at most ${listing.maxGuests} guests` });
  }

  const isOverlapping = await Booking.exists({
    listing: listing._id,
    checkIn: { $lt: checkOutDate },
    checkOut: { $gt: checkInDate },
  });
  if (isOverlapping) {
    return res.status(409).json({ message: 'These dates are already booked' });
  }

  const nights = Math.round((checkOutDate - checkInDate) / DAY_MS);
  const booking = await Booking.create({
    listing: listing._id,
    guest: req.user._id,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    guests,
    totalPrice: nights * listing.pricePerNight,
  });

  res.status(201).json(booking);
};

const getMyBookings = async (req, res) => {
  const bookings = await Booking.find({ guest: req.user._id })
    .sort({ checkIn: -1 })
    .populate('listing', 'title location images pricePerNight');
  res.json(bookings);
};

const getHostBookings = async (req, res) => {
  const hostListings = await Listing.find({ host: req.user._id }).select('_id');
  const bookings = await Booking.find({ listing: { $in: hostListings.map((l) => l._id) } })
    .sort({ checkIn: 1 })
    .populate('listing', 'title')
    .populate('guest', 'name');
  res.json(bookings);
};

const cancelBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  if (!booking.guest.equals(req.user._id)) {
    return res.status(403).json({ message: 'You can only cancel your own bookings' });
  }
  if (booking.checkIn <= getToday()) {
    return res.status(400).json({ message: 'Past or ongoing bookings cannot be cancelled' });
  }

  await booking.deleteOne();
  res.json({ message: 'Booking cancelled' });
};

module.exports = { createBooking, getMyBookings, getHostBookings, cancelBooking };