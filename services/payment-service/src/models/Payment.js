const mongoose = require('mongoose');
const crypto = require('crypto');
const { PAYMENT_STATUS } = require('../../../../packages/shared');

/**
 * Generate a unique transaction ID
 * Format: TXN-{timestamp_hex}-{random_hex}
 * @returns {string} Transaction ID
 */
const generateTransactionId = () => {
  const timestamp = Date.now().toString(16).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TXN-${timestamp}-${random}`;
};

/**
 * Refund sub-schema
 */
const refundSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Refund amount is required'],
      min: [0, 'Refund amount cannot be negative'],
    },
    reason: {
      type: String,
      required: [true, 'Refund reason is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/**
 * Main Payment schema
 */
const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: [true, 'Order ID is required'],
      index: true,
    },
    userId: {
      type: String,
      required: [true, 'User ID is required'],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
      uppercase: true,
    },
    method: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: {
        values: ['card', 'upi', 'netbanking', 'wallet', 'cod'],
        message: 'Invalid payment method: {VALUE}. Must be one of: card, upi, netbanking, wallet, cod',
      },
    },
    status: {
      type: String,
      enum: {
        values: Object.values(PAYMENT_STATUS),
        message: 'Invalid payment status: {VALUE}',
      },
      default: PAYMENT_STATUS.PENDING,
    },
    transactionId: {
      type: String,
      unique: true,
      index: true,
    },
    cardLast4: {
      type: String,
      default: null,
      validate: {
        validator: function (v) {
          return v === null || /^\d{4}$/.test(v);
        },
        message: 'cardLast4 must be exactly 4 digits',
      },
    },
    failureReason: {
      type: String,
      default: null,
      trim: true,
    },
    refunds: {
      type: [refundSchema],
      default: [],
    },
    totalRefunded: {
      type: Number,
      default: 0,
      min: [0, 'Total refunded cannot be negative'],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Compound Indexes ────────────────────────────────────────────────────────
paymentSchema.index({ status: 1, createdAt: -1 });

// ─── Pre-save Hook: Auto-generate transactionId ──────────────────────────────
paymentSchema.pre('save', async function (next) {
  if (this.isNew && !this.transactionId) {
    let transactionId;
    let isUnique = false;

    while (!isUnique) {
      transactionId = generateTransactionId();
      const existing = await mongoose.model('Payment').findOne({ transactionId });
      if (!existing) {
        isUnique = true;
      }
    }
    this.transactionId = transactionId;
  }
  next();
});

const Payment = mongoose.model('Payment', paymentSchema);

module.exports = Payment;
