import { Router } from 'express';
import * as committeeController from '../controllers/committee.controller.js';
import * as votingController from '../controllers/voting.controller.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { UserRole, createCommitteeMessageSchema, createVotingSessionSchema, castVoteSchema } from '@buildings-service/shared';

const router = Router();

// Messages
router.get('/messages', committeeController.getMessages);
router.get('/messages/:id', committeeController.getMessageById);
router.post('/messages', authorize(UserRole.COMMITTEE, UserRole.MANAGEMENT_COMPANY), validate(createCommitteeMessageSchema), committeeController.createMessage);
router.put('/messages/:id', authorize(UserRole.COMMITTEE, UserRole.MANAGEMENT_COMPANY), committeeController.updateMessage);
router.delete('/messages/:id', authorize(UserRole.COMMITTEE, UserRole.MANAGEMENT_COMPANY), committeeController.deleteMessage);
router.patch('/messages/:id/pin', authorize(UserRole.COMMITTEE, UserRole.MANAGEMENT_COMPANY), committeeController.togglePin);
router.patch('/messages/:id/read', committeeController.markAsRead);

// Voting
router.get('/voting', votingController.getSessions);
router.get('/voting/:id', votingController.getSessionById);
router.post('/voting', authorize(UserRole.COMMITTEE, UserRole.MANAGEMENT_COMPANY), validate(createVotingSessionSchema), votingController.createSession);
router.patch('/voting/:id/activate', authorize(UserRole.COMMITTEE, UserRole.MANAGEMENT_COMPANY), votingController.activateSession);
router.patch('/voting/:id/close', authorize(UserRole.COMMITTEE, UserRole.MANAGEMENT_COMPANY), votingController.closeSession);
router.post('/voting/:id/vote', validate(castVoteSchema), votingController.castVote);
router.get('/voting/:id/results', votingController.getResults);

export default router;
