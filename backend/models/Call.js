import mongoose from 'mongoose';

// Call history. Media itself is handled by Stream Video and never stored here.
const callSchema = new mongoose.Schema(
  {
    streamCallId: { type: String, required: true, unique: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    channelCid: String,
    isGroup: { type: Boolean, default: false },
    callType: { type: String, enum: ['audio', 'video'], required: true },
    status: { type: String, enum: ['ringing', 'ongoing', 'completed', 'missed', 'rejected'], default: 'ringing' },
    joinedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    startedAt: Date,
    endedAt: Date,
    duration: { type: Number, default: 0 },
  },
  { timestamps: true }
);

callSchema.index({ members: 1, createdAt: -1 });

export default mongoose.model('Call', callSchema);
