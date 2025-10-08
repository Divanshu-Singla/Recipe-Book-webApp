const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const mongoose = require('mongoose'); 

const app = express();
const PORT = 3000;

app.use(cors({ origin: "http://localhost:5173", credentials: true }));


mongoose.connect('mongodb://127.0.0.1:27017/newdb', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('MongoDB connected successfully'))
.catch(err => console.error('MongoDB connection error:', err));

app.use(express.static(path.join(__dirname, '../frontend')));
app.use(cors());
app.use(bodyParser.json());

const userRoutes = require('./routes/users');
const recipeRoutes = require('./routes/recipes');
const reviewRoutes = require('./routes/reviews');
const blogRoutes = require('./routes/blog');
const nutritionRoutes = require('./routes/nutritionReviews');

app.use('/users', userRoutes);
app.use('/recipes', recipeRoutes);
app.use('/reviews', reviewRoutes);
app.use('/blog', blogRoutes);
app.use('/nutrition', nutritionRoutes);


app.get('/about', (req, res) => {
    res.send("Welcome to the Recipe Book API!");
});


app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
});
