export interface IVote {
  _id: string;
  sessionId: string;
  voterId: string;
  selectedOption: string;
  votedAt: Date;
}
