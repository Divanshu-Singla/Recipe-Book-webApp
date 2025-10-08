const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: { type: String, enum: ['guest', 'registered', 'admin', 'blogger', 'nutritionist'], default: 'registered' }
});

module.exports = mongoose.model('User', userSchema);
