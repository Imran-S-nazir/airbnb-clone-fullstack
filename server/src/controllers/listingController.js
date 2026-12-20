const Listing = require('../models/Listing');
const Booking = require('../models/Booking');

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

const getListings = async (req, res) => {
  const listings = await Listing.find().sort({ createdAt: -1 }).populate('host', 'name');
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

  const today = new Date(new Date().toISOString().slice(0, 10));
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
  await listing.deleteOne();
  res.json({ message: 'Listing deleted' });
};

module.exports = { getListings, getListing, createListing, updateListing, deleteListing };