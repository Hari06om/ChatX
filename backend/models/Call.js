import mongoose from 'mongoose';

const callSchema = new mongoose.Schema(
  {
    caller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    callType: { type: String, enum: ['audio', 'video'], required: true },
    status: {
      type: String,
      enum: ['ringing', 'ongoing', 'completed', 'missed', 'rejected', 'failed'],
      default: 'ringing',
    },
    startedAt: Date,
    endedAt: Date,
    duration: { type: Number, default: 0 }, // seconds
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

callSchema.index({ caller: 1, createdAt: -1 });
callSchema.index({ receiver: 1, createdAt: -1 });

export default mongoose.model('Call', callSchema);
