import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTenantModel } from '../models/getModel.js';
import { ApiError } from '../utils/apiError.js';
import { getPagination, buildPaginatedResponse } from '../utils/paginationHelper.js';

export const getSessions = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');
  const { page, limit, skip } = getPagination(req);

  const filter: Record<string, unknown> = {};
  if (req.query.buildingId) filter.buildingId = req.query.buildingId;
  if (req.query.status) filter.status = req.query.status;

  const [sessions, total] = await Promise.all([
    VotingSession.find(filter)
      .populate('buildingId', 'name')
      .populate('createdBy', 'firstName lastName')
      .skip(skip).limit(limit).sort({ createdAt: -1 }),
    VotingSession.countDocuments(filter),
  ]);

  res.json(buildPaginatedResponse(sessions, total, page, limit));
});

export const getSessionById = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');
  const session = await VotingSession.findById(req.params.id)
    .populate('buildingId', 'name address')
    .populate('createdBy', 'firstName lastName email')
    .populate('eligibleVoters', 'firstName lastName email');
  if (!session) throw ApiError.notFound('הצבעה לא נמצאה');
  res.json({ success: true, data: session });
});

export const createSession = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');
  const session = await VotingSession.create({
    ...req.body,
    createdBy: req.user!.userId,
  });
  res.status(201).json({ success: true, data: session });
});

export const updateSession = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');
  const session = await VotingSession.findById(req.params.id);
  if (!session) throw ApiError.notFound('הצבעה לא נמצאה');
  if (session.status !== 'draft') throw ApiError.badRequest('ניתן לערוך רק הצבעות בסטטוס טיוטה');

  const updated = await VotingSession.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  res.json({ success: true, data: updated });
});

export const deleteSession = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');
  const session = await VotingSession.findById(req.params.id);
  if (!session) throw ApiError.notFound('הצבעה לא נמצאה');
  if (session.status === 'active') throw ApiError.badRequest('לא ניתן למחוק הצבעה פעילה');

  await VotingSession.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'הצבעה נמחקה בהצלחה' });
});

export const activateSession = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');
  const Notification = getTenantModel(req.tenantDb!, 'Notification');

  const session = await VotingSession.findById(req.params.id);
  if (!session) throw ApiError.notFound('הצבעה לא נמצאה');
  if (session.status !== 'draft') throw ApiError.badRequest('ניתן להפעיל רק הצבעות בסטטוס טיוטה');

  session.status = 'active';
  await session.save();

  // Notify eligible voters
  if (session.eligibleVoters && session.eligibleVoters.length > 0) {
    for (const voterId of session.eligibleVoters) {
      await Notification.create({
        userId: voterId,
        type: 'voting',
        title: 'הצבעה חדשה',
        body: `הצבעה חדשה זמינה: ${session.title}`,
        data: { sessionId: session._id },
        channels: ['in_app'],
      });
    }
  }

  res.json({ success: true, data: session });
});

export const closeSession = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');

  const session = await VotingSession.findById(req.params.id);
  if (!session) throw ApiError.notFound('הצבעה לא נמצאה');
  if (session.status !== 'active') throw ApiError.badRequest('ניתן לסגור רק הצבעות פעילות');

  session.status = 'closed';
  await session.save();

  res.json({ success: true, data: session });
});

export const castVote = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');
  const Vote = getTenantModel(req.tenantDb!, 'Vote');

  const session = await VotingSession.findById(req.params.id);
  if (!session) throw ApiError.notFound('הצבעה לא נמצאה');
  if (session.status !== 'active') throw ApiError.badRequest('ההצבעה אינה פעילה');

  const now = new Date();
  if (now < new Date(session.startDate) || now > new Date(session.endDate)) {
    throw ApiError.badRequest('ההצבעה אינה בטווח התאריכים המותר');
  }

  // Check if user is eligible
  if (session.eligibleVoters && session.eligibleVoters.length > 0) {
    const isEligible = session.eligibleVoters.some(
      (id: any) => id.toString() === req.user!.userId.toString(),
    );
    if (!isEligible) throw ApiError.forbidden('אינך זכאי להצביע בהצבעה זו');
  }

  // Check for duplicate vote (unique index will also enforce this)
  const existingVote = await Vote.findOne({
    sessionId: req.params.id,
    voterId: req.user!.userId,
  });
  if (existingVote) throw ApiError.conflict('כבר הצבעת בהצבעה זו');

  const { selectedOption } = req.body;

  // Validate that the selected option exists
  const validOption = session.options.some((opt: any) => opt.label === selectedOption);
  if (!validOption) throw ApiError.badRequest('אפשרות הצבעה לא תקינה');

  const vote = await Vote.create({
    sessionId: req.params.id,
    voterId: req.user!.userId,
    selectedOption,
  });

  // Increment voter count
  session.voterCount = (session.voterCount || 0) + 1;
  await session.save();

  res.status(201).json({ success: true, data: vote });
});

export const getResults = asyncHandler(async (req: Request, res: Response) => {
  const VotingSession = getTenantModel(req.tenantDb!, 'VotingSession');
  const Vote = getTenantModel(req.tenantDb!, 'Vote');

  const session = await VotingSession.findById(req.params.id)
    .populate('buildingId', 'name');
  if (!session) throw ApiError.notFound('הצבעה לא נמצאה');

  const votes = await Vote.aggregate([
    { $match: { sessionId: session._id } },
    {
      $group: {
        _id: '$selectedOption',
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
  ]);

  const totalVotes = votes.reduce((sum, v) => sum + v.count, 0);

  const results = votes.map((v) => ({
    option: v._id,
    count: v.count,
    percentage: totalVotes > 0 ? Math.round((v.count / totalVotes) * 10000) / 100 : 0,
  }));

  res.json({
    success: true,
    data: {
      session: {
        _id: session._id,
        title: session.title,
        status: session.status,
        options: session.options,
        startDate: session.startDate,
        endDate: session.endDate,
      },
      totalVotes,
      totalEligible: session.eligibleVoters?.length || 0,
      turnout: session.eligibleVoters?.length
        ? Math.round((totalVotes / session.eligibleVoters.length) * 10000) / 100
        : 0,
      results,
    },
  });
});
