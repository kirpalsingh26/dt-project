import mongoose from 'mongoose';

const LOCAL_MONGODB_URI = 'mongodb://127.0.0.1:27017/smart-college-canteen';

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || LOCAL_MONGODB_URI;
  const isDev = process.env.NODE_ENV !== 'production';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);

    if (isDev && uri !== LOCAL_MONGODB_URI) {
      console.warn(`Falling back to local MongoDB (${LOCAL_MONGODB_URI}) in development mode...`);
      try {
        const localConn = await mongoose.connect(LOCAL_MONGODB_URI, {
          serverSelectionTimeoutMS: 5000,
        });
        console.log(`MongoDB connected (local fallback): ${localConn.connection.host}`);
        return localConn;
      } catch (localError) {
        console.error(`Local MongoDB fallback error: ${localError.message}`);
        throw localError;
      }
    }

    throw error;
  }
};

export default connectDB;
