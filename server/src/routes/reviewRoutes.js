const express = require('express');
const { createReview, updateReview, deleteReview } = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('guest'));

router.post('/', createReview);
router.route('/:id').put(updateReview).delete(deleteReview);

module.exports = router;