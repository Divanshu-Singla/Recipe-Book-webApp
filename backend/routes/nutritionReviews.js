const express = require('express');
const fs = require('fs');
const NutritionReview = require('../models/NutritionReview');
const Recipe = require('../models/Recipe');
const router = express.Router();

const readSession = () => {
  try {
    return JSON.parse(fs.readFileSync('./session.json', 'utf8'));
  } catch {
    return null;
  }
};

// POST /nutritionReviews
router.post('/', async (req, res) => {
  const session = readSession();
  if (!session || session.role !== 'nutritionist') {
    return res.status(403).json({ message: 'Only nutritionists can add nutritional reviews.' });
  }

  const { recipeName, calories, protein, carbs, fat, additionalInfo } = req.body;
  if (!recipeName || calories === undefined || protein === undefined || carbs === undefined || fat === undefined) {
    return res.status(400).json({ message: 'Recipe name, calories, protein, carbs, and fat are required.' });
  }

  try {
    const recipe = await Recipe.findOne({ title: new RegExp(`^${recipeName}$`, 'i') });
    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    const newReview = await NutritionReview.create({
      recipeName,
      calories,
      protein,
      carbs,
      fat,
      additionalInfo: additionalInfo || "",
      userId: session.userId
    });

    res.json({ message: 'Nutrition review added successfully', review: newReview });
  } catch (err) {
    res.status(500).json({ message: 'Failed to add nutrition review', error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const nutritionReviews = await NutritionReview.find();
    res.json(nutritionReviews);
  } catch (err) {
    res.status(500).json({ message: 'Failed to get nutrition reviews', error: err.message });
  }
});


router.delete('/:id', async (req, res) => {
  const session = readSession();
  if (!session) {
    return res.status(401).json({ message: 'Not logged in.' });
  }

  try {
    const review = await NutritionReview.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Nutrition review not found.' });
    }

    if (session.role !== 'admin' && review.userId !== session.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this review.' });
    }

    await review.deleteOne();
    res.json({ message: 'Nutrition review deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete nutrition review', error: err.message });
  }
});

module.exports = router;
