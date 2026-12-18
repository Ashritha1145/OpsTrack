require('dotenv').config();
const { createApp } = require('./app');
const { connectDB } = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`OpsTrack server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start OpsTrack server:', error.message);
    process.exit(1);
  }
}

startServer();
