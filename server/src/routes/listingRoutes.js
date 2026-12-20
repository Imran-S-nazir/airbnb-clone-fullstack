const express = require('express');
const {
  getListings,
  getListing,
  createListing,
  updateListing,
  deleteListing,
} = require('../controllers/listingController');
const { getListingReviews } = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.route('/').get(getListings).post(protect, authorize('host'), createListing);

router
  .route('/:id')
  .get(getListings)
  .put(protect, authorize('host'), updateListing)
  .delete(protect, authorize('host'), deleteListing);

router.get('/:id/reviews', getListingReviews);

module.exports = router;