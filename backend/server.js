
require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

// Comment routes read and write MongoDB. The in-memory posts API still
// starts when MONGODB_URI is unset.
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then((conn) => {
      console.log(`MongoDB Connected: ${conn.connection.host}`);
    })
    .catch((error) => {
      console.error('MongoDB connection error:', error.message);
    });
}

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Running in ${process.env.NODE_ENV || 'development'} mode`);
});
