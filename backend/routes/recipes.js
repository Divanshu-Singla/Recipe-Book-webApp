const express = require('express');
const fs = require('fs');
const Recipe = require('../models/Recipe');
const router = express.Router();

const readSession = () => {
  try {
    return JSON.parse(fs.readFileSync('./session.json', 'utf8'));
  } catch {
    return {};
  }
};

router.post('/', async (req, res) => {
  const { userId, role } = readSession();
  if (!userId || role === 'guest') {
    return res.status(403).json({ message: 'Guests are not allowed to create recipes' });
  }

  const { title, ingredients, category, instructions } = req.body;
  if (!title || !ingredients || !instructions) {
    return res.status(400).json({ message: 'Missing fields' });
  }

  try {
    const newRecipe = await Recipe.create({
      title,
      ingredients,
      category,
      instructions,
      createdBy: userId
    });

    res.json({ message: 'Recipe added', recipe: newRecipe });
  } catch (err) {
    res.status(500).json({ message: 'Failed to add recipe', error: err });
  }
});

router.get('/', async (req, res) => {
  try {
    const query = req.query.category ? { category: req.query.category } : {};
    const recipes = await Recipe.find(query);
    res.json(recipes);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch recipes', error: err });
  }
});

router.put('/:id', async (req, res) => {
  const { userId, role } = readSession();
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });

    if (recipe.createdBy !== userId && role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to update' });
    }

    Object.assign(recipe, req.body);
    await recipe.save();
    res.json({ message: 'Recipe updated', recipe });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update recipe', error: err });
  }
});

router.delete('/:id', async (req, res) => {
  const { userId, role } = readSession();
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });

    if (recipe.createdBy !== userId && role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to delete' });
    }

    await recipe.deleteOne();
    res.json({ message: 'Recipe deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete recipe', error: err });
  }
});

module.exports = router;
