const Review = require('../models/Review');
const Booking = require('../models/Booking');
const { getToday } = require('../utils/dates');

const isValidRating = (value) => Number.isInteger(value) && value >= 1 && value <= 5;
const isValidComment = (value) => typeof value === 'string' && value.trim() !== '';

const findOwnReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404).json({ message: 'Review not found' });
    return null;
  }
  if (!review.guest.equals(req.user._id)) {
    res.status(403).json({ message: 'You can only change your own reviews' });
    return null;
  }
  return review;
};

const getListingReviews = async (req, res) => {
  const reviews = await Review.find({ listing: req.params.id })
    .sort({ createdAt: -1 })
    .populate('guest', 'name');
  res.json(reviews);
};

const createReview = async (req, res) => {
  const { bookingId, rating, comment } = req.body || {};

  if (!bookingId) {
    return res.status(400).json({ message: 'bookingId is required' });
  }
  if (!isValidRating(rating)) {
    return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' });
  }
  if (!isValidComment(comment)) {
    return res.status(400).json({ message: 'Comment is required' });
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  if (!booking.guest.equals(req.user._id)) {
    return res.status(403).json({ message: 'You can only review your own stays' });
  }
  if (booking.checkOut > getToday()) {
    return res.status(400).json({ message: 'You can review a stay only after check-out' });
  }
  if (await Review.exists({ booking: booking._id })) {
    return res.status(409).json({ message: 'You have already reviewed this stay' });
  }

  const review = await Review.create({
    listing: booking.listing,
    guest: req.user._id,
    booking: booking._id,
    rating,
    comment,
  });
  await Review.updateListingRating(review.listing);

  res.status(201).json(review);
};

const updateReview = async (req, res) => {
  const { rating, comment } = req.body || {};

  if (rating !== undefined && !isValidRating(rating)) {
    return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' });
  }
  if (comment !== undefined && !isValidComment(comment)) {
    return res.status(400).json({ message: 'Comment cannot be empty' });
  }

  const review = await findOwnReview(req, res);
  if (!review) return;

  if (rating !== undefined) review.rating = rating;
  if (comment !== undefined) review.comment = comment;
  await review.save();
  await Review.updateListingRating(review.listing);

  res.json(review);
};

const deleteReview = async (req, res) => {
  const review = await findOwnReview(req, res);
  if (!review) return;

  await review.deleteOne();
  await Review.updateListingRating(review.listing);

  res.json({ message: 'Review deleted' });
};

module.exports = { getListingReviews, createReview, updateReview, deleteReview };