import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'canteen_settings',
      unique: true,
    },
    canteenName: {
      type: String,
      default: 'Smart College Canteen',
      trim: true,
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    openingTime: {
      type: String,
      default: '08:00',
    },
    closingTime: {
      type: String,
      default: '20:00',
    },
    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 30,
    },
    allowOrders: {
      type: Boolean,
      default: true,
    },
    announcement: {
      type: String,
      default: 'Fresh meals prepared daily. Order online and pick up at Counter 1 & 2!',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Setting = mongoose.model('Setting', settingSchema);

export const getCanteenSettings = async () => {
  let settings = await Setting.findOne({ singletonKey: 'canteen_settings' });
  if (!settings) {
    settings = await Setting.create({ singletonKey: 'canteen_settings' });
  }
  return settings;
};

export default Setting;
