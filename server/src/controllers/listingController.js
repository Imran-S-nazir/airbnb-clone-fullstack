const Listing = require('../models/Listing');
const Booking = require('../models/Booking');
const { getToday } = require('../utils/dates');
const Review = require('../models/Review');
const escapeRegex = require('../utils/escapeRegex');

const LISTING_FIELDS = [
  'title',
  'description',
  'pricePerNight',
  'maxGuests',
  'location',
  'coordinates',
  'images',
];

// Only copy allowed fields, so a request can never change `host` or `_id`
const pickListingFields = (body = {}) => {
  const data = {};
  LISTING_FIELDS.forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field];
  });
  return data;
};

const findOwnedListing = async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    res.status(404).json({ message: 'Listing not found' });
    return null;
  }
  if (!listing.host.equals(req.user._id)) {
    res.status(403).json({ message: 'You can only change your own listings' });
    return null;
  }
  return listing;
};

const parseNumberParam = (value) => {
  if (value === undefined || value === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const getListings = async (req, res) => {
  const { city, minPrice, maxPrice, guests } = req.query;
  const filter = {};

  if (city !== undefined) {
    if (typeof city !== 'string') {
      return res.status(400).json({ message: 'city must be text' });
    }
    if (city.trim()) {
      filter['location.city'] = { $regex: escapeRegex(city.trim()), $options: 'i' };
    }
  }

  const min = parseNumberParam(minPrice);
  const max = parseNumberParam(maxPrice);
  const guestCount = parseNumberParam(guests);

  if ([min, max, guestCount].includes(null)) {
    return res
      .status(400)
      .json({ message: 'minPrice, maxPrice and guests must be positive numbers' });
  }
  if (min !== undefined && max !== undefined && min > max) {
    return res.status(400).json({ message: 'minPrice cannot be more than maxPrice' });
  }

  if (min !== undefined || max !== undefined) {
    filter.pricePerNight = {};
    if (min !== undefined) filter.pricePerNight.$gte = min;
    if (max !== undefined) filter.pricePerNight.$lte = max;
  }
  if (guestCount !== undefined) {
    filter.maxGuests = { $gte: guestCount };
  }

  const listings = await Listing.find(filter).sort({ createdAt: -1 }).populate('host', 'name');
  res.json(listings);
};

const getListing = async (req, res) => {
  const listing = await Listing.findById(req.params.id).populate('host', 'name');
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }
  res.json(listing);
};

const createListing = async (req, res) => {
  const listing = await Listing.create({ ...pickListingFields(req.body), host: req.user._id });
  res.status(201).json(listing);
};

const updateListing = async (req, res) => {
  const listing = await findOwnedListing(req, res);
  if (!listing) return;

  listing.set(pickListingFields(req.body));
  await listing.save();
  res.json(listing);
};

const deleteListing = async (req, res) => {
  const listing = await findOwnedListing(req, res);
  if (!listing) return;

  const today = getToday();
  const hasUpcomingBookings = await Booking.exists({
    listing: listing._id,
    checkOut: { $gt: today },
  });
  if (hasUpcomingBookings) {
    return res
      .status(409)
      .json({ message: 'This listing has upcoming bookings and cannot be deleted' });
  }

  await Booking.deleteMany({ listing: listing._id });
  await Review.deleteMany({ listing: listing._id });
  await listing.deleteOne();
  res.json({ message: 'Listing deleted' });
};

module.exports = { getListings, getListing, createListing, updateListing, deleteListing };