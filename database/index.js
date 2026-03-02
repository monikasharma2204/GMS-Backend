const mongoose = require('mongoose');

// Replace the URI string with your MongoDB deployment's connection string
const uri = "mongodb://localhost:27017/test_pos_db";

mongoose.connect(uri);

const db = mongoose.connection;

db.on('error', console.error.bind(console, 'connection error:'));
db.once('open', () => {
  console.log('Connected to MongoDB');
});

module.exports = mongoose; 