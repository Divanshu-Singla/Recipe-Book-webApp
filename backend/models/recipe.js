const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
  title: String,
  ingredients: [String],
  category: String,
  instructions: String,
  createdBy: String // userId
});

module.exports = mongoose.model('Recipe', recipeSchema);
