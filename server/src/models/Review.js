const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
    guest: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: {
      type: String,
      required: [true, 'Comment is required'],
      trim: true,
      maxlength: [1000, 'Comment must be at most 1000 characters'],
    },
  },
  { timestamps: true }
);

reviewSchema.statics.updateListingRating = async function (listingId) {
  const [stats] = await this.aggregate([
    { $match: { listing: listingId } },
    { $group: { _id: '$listing', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  await mongoose.model('Listing').findByIdAndUpdate(listingId, {
    averageRating: stats ? Math.round(stats.average * 10) / 10 : 0,
    reviewCount: stats ? stats.count : 0,
  });
};

module.exports = mongoose.model('Review', reviewSchema);