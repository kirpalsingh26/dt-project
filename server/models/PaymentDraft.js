import mongoose from 'mongoose';

const paymentDraftSchema = new mongoose.Schema(
  {
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: {
      type: Array,
      required: true,
    },
    subtotal: {
      type: Number,
      required: true,
    },
    tax: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    maxPrepTime: {
      type: Number,
      default: 10,
    },
    notes: {
      type: String,
      default: '',
    },
    returnOrigin: {
      type: String,
      default: 'http://localhost:5173',
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 60 * 60 * 1000),
      index: { expires: 0 },
    },
  },
  { timestamps: true }
);

const PaymentDraft = mongoose.model('PaymentDraft', paymentDraftSchema);
export default PaymentDraft;
