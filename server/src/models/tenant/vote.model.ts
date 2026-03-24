import { Schema } from 'mongoose';

export const VoteSchema = new Schema({
  sessionId: { type: Schema.Types.ObjectId, ref: 'VotingSession', required: true },
  voterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  selectedOption: { type: String, required: true },
  votedAt: { type: Date, default: Date.now },
});

VoteSchema.index({ sessionId: 1, voterId: 1 }, { unique: true });
