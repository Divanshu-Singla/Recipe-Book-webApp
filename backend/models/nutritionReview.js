const mongoose = require('mongoose');

const nutritionReviewSchema = new mongoose.Schema({
  recipeName: { type: String, required: true },
  calories: { type: Number, required: true },
  protein: { type: Number, required: true },
  carbs: { type: Number, required: true },
  fat: { type: Number, required: true },
  additionalInfo: { type: String, default: "" },
  date: { type: Date, default: Date.now },
  userId: { type: String, required: true }
});

module.exports = mongoose.model('NutritionReview', nutritionReviewSchema);
