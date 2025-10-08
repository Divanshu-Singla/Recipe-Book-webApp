const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const Recipe = require('../models/Recipe');
const fs = require('fs');
const path = require('path');

const SESSION_FILE = './session.json';

const readSession = () => {
  try {
    return JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
  } catch (err) {
    return null;
  }
};

// POST: Create a review
router.post('/', async (req, res) => {
  const session = readSession();
  if (!session || session.role === 'guest') {
    return res.status(403).json({ message: 'Only logged-in users can post reviews.' });
  }

  const { recipeName, review } = req.body;
  if (!recipeName || !review) {
    return res.status(400).json({ message: 'Recipe name and review required' });
  }

  try {
    const recipe = await Recipe.findOne({ title: new RegExp(`^${recipeName}$`, 'i') });
    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    const newReview = new Review({
      recipeId: recipe._id,
      review,
      userId: session.userId,
      date: new Date().toISOString().split('T')[0]
    });

    await newReview.save();
    res.json({ message: 'Review added', review: newReview });
  } catch (err) {
    res.status(500).json({ message: 'Error saving review', error: err.message });
  }
});

// GET all reviews
router.get('/', async (req, res) => {
  try {
    const reviews = await Review.find().populate('recipeId userId', 'title name');
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching reviews' });
  }
});

// GET reviews by recipe name
router.get('/:recipeName', async (req, res) => {
  try {
    const recipe = await Recipe.findOne({ title: new RegExp(`^${req.params.recipeName}$`, 'i') });
    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    const reviews = await Review.find({ recipeId: recipe._id }).populate('userId', 'name');
    if (reviews.length === 0) {
      return res.status(404).json({ message: 'No reviews found for this recipe' });
    }

    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching reviews' });
  }
});

// DELETE review
router.delete('/:id', async (req, res) => {
  const session = readSession();
  if (!session) {
    return res.status(401).json({ message: 'Not logged in.' });
  }

  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    if (session.role !== 'admin' && String(review.userId) !== String(session.userId)) {
      return res.status(403).json({ message: 'Not authorized to delete this review.' });
    }

    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: 'Review deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting review', error: err.message });
  }
});

module.exports = router;
