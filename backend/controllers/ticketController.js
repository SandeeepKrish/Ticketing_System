const path = require('path');
const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const TicketHistory = require('../models/TicketHistory');
const Comment = require('../models/Comment');
const Department = require('../models/Department');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const nextTicketId = require('../utils/ticketId');
const { notify, notifyAdmins, notifyDepartment } = require('../utils/notify');
const { uploadDir, removeFiles } = require('../middleware/upload');
const { STATUSES, PRIORITIES } = require('../utils/constants');

const PENDING_STATUSES = ['Awaiting Information', 'On Hold'];
const POPULATE = [
  { path: 'department', select: 'name code' },
  { path: 'createdBy', select: 'name username' },
  { path: 'assignedTo', select: 'name username' },
];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const idOf = (x) => (x ? String(x._id ? x._id : x) : '');
const isId = (v) => typeof v === 'string' && mongoose.isValidObjectId(v);

const isDeptMember = (ticket, user) =>
  Boolean(user?.department && ticket?.department && idOf(user.department) === idOf(ticket.department));

const hasMenu = (user, key) =>
  user?.role === 'admin' || !Array.isArray(user?.allowedMenus) || user.allowedMenus.includes(key);

// Ownership rule enforced on the server: admin, creator, assignee, or member of the ticket's department.
const canAccess = (ticket, user) =>
  user.role === 'admin' ||
  idOf(ticket.createdBy) === idOf(user._id) ||
  (ticket.assignedTo && idOf(ticket.assignedTo) === idOf(user._id)) ||
  isDeptMember(ticket, user);

// Status update rule:
// - Admin can always update status.
// - If assigned, only the assigned user (or admin) can update status.
// - If unassigned, any active member of the ticket's department can claim & update status.
const canManageStatus = (ticket, user) => {
  if (user.role === 'admin') return true;
  if (ticket.assignedTo) return idOf(ticket.assignedTo) === idOf(user._id);
  return isDeptMember(ticket, user);
};

// Atomic first-responder claim: guarantees at most one department member wins an unassigned ticket.
async function tryAutoAssign(ticket, user, reason) {
  if (ticket.assignedTo || user.role === 'admin' || !isDeptMember(ticket, user)) {
    return { claimed: false, takenBy: null };
  }
  const claimedDoc = await Ticket.findOneAndUpdate(
    { _id: ticket._id, assignedTo: null },
    { $set: { assignedTo: user._id } },
    { new: true }
  );
  if (!claimedDoc) {
    const fresh = await Ticket.findById(ticket._id).select('assignedTo').populate('assignedTo', 'name');
    if (fresh?.assignedTo && idOf(fresh.assignedTo) !== idOf(user._id)) {
      return { claimed: false, takenBy: fresh.assignedTo };
    }
    if (fresh?.assignedTo) ticket.assignedTo = fresh.assignedTo._id;
    return { claimed: false, takenBy: null };
  }
  ticket.assignedTo = user._id;
  await TicketHistory.create({
    ticket: ticket._id,
    action: 'assigned',
    updatedBy: user._id,
    remarks: `Auto-assigned to ${user.name} (${reason})`,
  });
  return { claimed: true, takenBy: null };
}

const emptyCounts = () => ({
  all: 0,
  Open: 0,
  'Work In Progress': 0,
  Pending: 0,
  'Awaiting Information': 0,
  'On Hold': 0,
  Resolved: 0,
  ResolvedHistory: 0,
  Closed: 0,
});

async function computeStatusCounts(baseFilter) {
  const rows = await Ticket.aggregate([
    { $match: baseFilter },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        resolvedEver: {
          $sum: {
            $cond: [
              {
                $or: [
                  { $eq: ['$status', 'Resolved'] },
                  { $and: [{ $eq: ['$status', 'Closed'] }, { $ne: [{ $ifNull: ['$resolvedAt', null] }, null] }] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);
  const counts = emptyCounts();
  for (const r of rows) {
    counts[r._id] = r.count;
    counts.all += r.count;
    counts.ResolvedHistory += r.resolvedEver;
  }
  counts.Pending = counts['Awaiting Information'] + counts['On Hold'];
  return counts;
}

function buildFilter(q, { skipStatus = false } = {}) {
  const s = (k) => (typeof q[k] === 'string' ? q[k] : '');
  const f = {};
  const and = [];
  if (!skipStatus) {
    if (s('status') === 'Pending') f.status = { $in: PENDING_STATUSES };
    else if (s('status') === 'ResolvedHistory') {
      and.push({ $or: [{ status: 'Resolved' }, { status: 'Closed', resolvedAt: { $ne: null } }] });
    } else if (STATUSES.includes(s('status'))) {
      f.status = s('status');
    }
  }
  if (PRIORITIES.includes(s('priority'))) f.priority = s('priority');
  if (isId(s('department'))) f.department = new mongoose.Types.ObjectId(s('department'));
  if (s('assignedTo') === 'unassigned') f.assignedTo = null;
  else if (isId(s('assignedTo'))) f.assignedTo = new mongoose.Types.ObjectId(s('assignedTo'));
  if (s('from') || s('to')) {
    f.createdAt = {};
    if (s('from')) f.createdAt.$gte = new Date(s('from'));
    if (s('to')) {
      const d = new Date(s('to'));
      d.setHours(23, 59, 59, 999);
      f.createdAt.$lte = d;
    }
  }
  if (s('search').trim()) {
    const r = new RegExp(esc(s('search').trim()), 'i');
    and.push({ $or: [{ ticketId: r }, { subject: r }] });
  }
  if (and.length) f.$and = and;
  return f;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function calcAgingDays(ticket) {
  if (!ticket?.createdAt) return 0;
  const createdMs = new Date(ticket.createdAt).getTime();
  if (!Number.isFinite(createdMs)) return 0;
  if (ticket.status === 'Closed') {
    if (!ticket.closedAt) return 0;
    const closedMs = new Date(ticket.closedAt).getTime();
    return Number.isFinite(closedMs) ? Math.max(0, Math.floor((closedMs - createdMs) / MS_PER_DAY)) : 0;
  }
  return Math.max(0, Math.floor((Date.now() - createdMs) / MS_PER_DAY));
}

const withAging = (ticket) => (ticket ? { ...ticket, agingDays: calcAgingDays(ticket) } : ticket);

async function paginate(filter, q, countFilter) {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(1000, Math.max(1, parseInt(q.limit, 10) || 10));
  const [rawTickets, total, counts] = await Promise.all([
    Ticket.find(filter).populate(POPULATE).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Ticket.countDocuments(filter),
    computeStatusCounts(countFilter),
  ]);
  const tickets = rawTickets.map(withAging);
  return { tickets, total, page, pages: Math.ceil(total / limit) || 1, counts };
}

async function loadDetail(id, user) {
  const [rawTicket, comments, history] = await Promise.all([
    Ticket.findById(id).populate(POPULATE).lean(),
    Comment.find({ ticket: id }).populate('author', 'name username role').sort({ createdAt: 1 }).lean(),
    TicketHistory.find({ ticket: id }).populate('updatedBy', 'name username').sort({ createdAt: -1 }).lean(),
  ]);
  const ticket = withAging(rawTicket);
  const isAdmin = user?.role === 'admin';
  const assignedToId = ticket?.assignedTo ? idOf(ticket.assignedTo) : '';
  const isAssignee = Boolean(assignedToId && assignedToId === idOf(user?._id));
  const isCreator = Boolean(ticket?.createdBy && idOf(ticket.createdBy) === idOf(user?._id));
  const permissions = user && ticket
    ? {
        canUpdateStatus: canManageStatus(ticket, user),
        canAssign: isAdmin,
        canEdit: isAdmin,
        canComment: isAdmin || ticket.status !== 'Closed',
        isDepartmentMember: !isAdmin && isDeptMember(ticket, user),
        isAssignee,
        isCreator,
        lockedByOther: !isAdmin && Boolean(assignedToId) && !isAssignee,
      }
    : undefined;
  return { ticket, comments, history, permissions };
}

exports.create = asyncHandler(async (req, res) => {
  if (!hasMenu(req.user, 'create_ticket')) {
    removeFiles(req.files);
    return res.status(403).json({ message: 'You do not have permission to create tickets' });
  }
  const { subject, description, department, priority } = req.body;
  const dept = await Department.findOne({ _id: department, isActive: true });
  if (!dept) {
    removeFiles(req.files);
    return res.status(400).json({ message: 'Selected department is not available' });
  }
  const attachments = (req.files || []).map((f) => ({ originalName: f.originalname, filename: f.filename, mimetype: f.mimetype, size: f.size }));
  const ticket = await Ticket.create({
    ticketId: await nextTicketId(),
    subject,
    description,
    department: dept._id,
    priority,
    createdBy: req.user._id,
    status: 'Open',
    attachments,
  });
  await TicketHistory.create({ ticket: ticket._id, action: 'created', toStatus: 'Open', updatedBy: req.user._id, remarks: 'Ticket created' });
  const payload = { title: `New ticket ${ticket.ticketId}`, message: `${req.user.name} raised "${subject}" for ${dept.name}`, ticket: ticket._id };
  await Promise.all([
    notifyAdmins(payload, req.user._id),
    notifyDepartment(dept._id, { title: `New ${dept.name} ticket ${ticket.ticketId}`, message: `${req.user.name} raised "${subject}"`, ticket: ticket._id }, req.user._id),
  ]);
  const createdTicket = await Ticket.findById(ticket._id).populate(POPULATE).lean();
  res.status(201).json({ ticket: withAging(createdTicket) });
});

exports.list = asyncHandler(async (req, res) =>
  res.json(await paginate(buildFilter(req.query), req.query, buildFilter(req.query, { skipStatus: true })))
);

exports.myTickets = asyncHandler(async (req, res) => {
  const scope = req.query.scope;
  if (scope === 'department' && !hasMenu(req.user, 'department_tickets')) {
    return res.status(403).json({ message: 'You do not have access to Department Tickets' });
  }
  if (scope === 'assigned' && !hasMenu(req.user, 'assigned_tasks')) {
    return res.status(403).json({ message: 'You do not have access to Assigned Tasks' });
  }
  if (scope !== 'department' && scope !== 'assigned' && !hasMenu(req.user, 'my_tickets') && !hasMenu(req.user, 'dashboard')) {
    return res.status(403).json({ message: 'You do not have access to My Tickets' });
  }
  const filter = buildFilter(req.query);
  const countFilter = buildFilter(req.query, { skipStatus: true });
  if (req.query.scope === 'department') {
    if (!req.user.department) {
      return res.json({ tickets: [], total: 0, page: 1, pages: 1, counts: emptyCounts() });
    }
    const deptId = new mongoose.Types.ObjectId(idOf(req.user.department));
    delete filter.createdBy;
    delete filter.assignedTo;
    filter.department = deptId; // strictly locked to user's own department
    delete countFilter.createdBy;
    delete countFilter.assignedTo;
    countFilter.department = deptId;
  } else if (req.query.scope === 'assigned') {
    filter.assignedTo = req.user._id;
    delete filter.createdBy;
    countFilter.assignedTo = req.user._id;
    delete countFilter.createdBy;
  } else {
    filter.createdBy = req.user._id;
    delete filter.assignedTo; // users can never widen their own scope through query params
    countFilter.createdBy = req.user._id;
    delete countFilter.assignedTo;
  }
  res.json(await paginate(filter, req.query, countFilter));
});

exports.get = asyncHandler(async (req, res) => {
  const t = await Ticket.findById(req.params.id).select('createdBy assignedTo department');
  if (!t) return res.status(404).json({ message: 'Ticket not found' });
  if (!canAccess(t, req.user)) return res.status(403).json({ message: 'You do not have access to this ticket' });
  res.json(await loadDetail(req.params.id, req.user));
});

exports.update = asyncHandler(async (req, res) => {
  const t = await Ticket.findById(req.params.id).populate('department', 'name');
  if (!t) return res.status(404).json({ message: 'Ticket not found' });
  const changes = [];
  let movedToDept = null;
  const { subject, description, priority, department } = req.body;
  if (subject !== undefined && subject !== t.subject) { t.subject = subject; changes.push('subject'); }
  if (description !== undefined && description !== t.description) { t.description = description; changes.push('description'); }
  if (priority !== undefined && priority !== t.priority) { changes.push(`priority ${t.priority} → ${priority}`); t.priority = priority; }
  if (department !== undefined && department !== idOf(t.department)) {
    const d = await Department.findOne({ _id: department, isActive: true });
    if (!d) return res.status(400).json({ message: 'Selected department is not available' });
    changes.push(`department ${t.department.name} → ${d.name}`);
    t.department = d._id;
    movedToDept = d;
  }
  if (!changes.length) return res.status(400).json({ message: 'No changes to save' });
  await t.save();
  await TicketHistory.create({ ticket: t._id, action: 'updated', updatedBy: req.user._id, remarks: `Updated: ${changes.join(', ')}` });
  if (movedToDept) {
    await notifyDepartment(
      movedToDept._id,
      { title: `Ticket ${t.ticketId} moved to ${movedToDept.name}`, message: t.subject, ticket: t._id },
      [req.user._id, t.createdBy]
    );
  }
  res.json(await loadDetail(t._id, req.user));
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const { status, remarks } = req.body;
  const t = await Ticket.findById(req.params.id).populate('assignedTo', 'name');
  if (!t) return res.status(404).json({ message: 'Ticket not found' });
  if (!canManageStatus(t, req.user)) {
    const ownerName = t.assignedTo?.name;
    return res.status(403).json({
      message: ownerName
        ? `This ticket is assigned to ${ownerName}. Only ${ownerName} or an administrator can update its status.`
        : 'Only the administrator, assignee, or linked department user can update this ticket status',
    });
  }
  if (t.status === status) return res.status(400).json({ message: `Ticket is already ${status}` });

  // Atomic first-responder claim if the ticket is currently unassigned.
  const { claimed, takenBy } = await tryAutoAssign(t, req.user, 'first status update');
  if (takenBy) {
    return res.status(409).json({
      message: `This ticket was just claimed by ${takenBy.name}. Please refresh the page.`,
    });
  }

  const previous = t.status;
  t.status = status;
  if (status === 'Awaiting Information') {
    t.previousStatus = previous;
  } else {
    t.previousStatus = null;
  }
  if (status === 'Resolved') { t.resolvedAt = new Date(); t.closedAt = null; }
  else if (status === 'Closed') { t.closedAt = new Date(); }
  else { t.resolvedAt = null; t.closedAt = null; }
  await t.save();
  await TicketHistory.create({ ticket: t._id, action: 'status_change', fromStatus: previous, toStatus: status, updatedBy: req.user._id, remarks: remarks || '' });

  const actorId = idOf(req.user._id);
  const title = claimed
    ? `${t.ticketId} claimed by ${req.user.name} · ${status}`
    : `${t.ticketId} is now ${status}`;
  const payload = {
    title,
    message: `${req.user.name}: ${remarks || `Status changed from ${previous} to ${status}`}`,
    ticket: t._id,
  };
  const recipients = [t.createdBy, t.assignedTo].map(idOf).filter((id) => id && id !== actorId);
  await notify(recipients, payload);
  if (req.user.role !== 'admin') await notifyAdmins(payload, actorId);
  if (claimed) {
    await notifyDepartment(
      t.department,
      { title: `${t.ticketId} assigned to ${req.user.name}`, message: `${req.user.name} took this ticket and marked it ${status}.`, ticket: t._id },
      [actorId, t.createdBy]
    );
  }
  res.json(await loadDetail(t._id, req.user));
});

exports.assign = asyncHandler(async (req, res) => {
  const t = await Ticket.findById(req.params.id);
  if (!t) return res.status(404).json({ message: 'Ticket not found' });
  const prevAssigneeId = t.assignedTo ? idOf(t.assignedTo) : '';
  let assignee = null;
  if (req.body.assignedTo) {
    assignee = await User.findOne({ _id: req.body.assignedTo, isActive: true });
    if (!assignee) return res.status(400).json({ message: 'Selected employee is not available' });
  }
  t.assignedTo = assignee ? assignee._id : null;
  await t.save();
  await TicketHistory.create({
    ticket: t._id, action: 'assigned', updatedBy: req.user._id,
    remarks: assignee ? `Assigned to ${assignee.name}` : 'Ticket unassigned',
  });
  const actorId = idOf(req.user._id);
  if (assignee) {
    if (idOf(assignee._id) !== actorId) {
      await notify([assignee._id], { title: `Ticket ${t.ticketId} assigned to you`, message: t.subject, ticket: t._id });
    }
    if (idOf(t.createdBy) !== actorId) {
      await notify([t.createdBy], { title: `${t.ticketId} assigned`, message: `Assigned to ${assignee.name}`, ticket: t._id });
    }
    if (prevAssigneeId && prevAssigneeId !== idOf(assignee._id) && prevAssigneeId !== actorId) {
      await notify([prevAssigneeId], { title: `${t.ticketId} reassigned`, message: `Reassigned to ${assignee.name}`, ticket: t._id });
    }
    await notifyDepartment(
      t.department,
      { title: `${t.ticketId} assigned to ${assignee.name}`, message: t.subject, ticket: t._id },
      [actorId, t.createdBy, assignee._id]
    );
  } else if (prevAssigneeId && prevAssigneeId !== actorId) {
    await notify([prevAssigneeId], { title: `${t.ticketId} unassigned`, message: t.subject, ticket: t._id });
  }
  res.json(await loadDetail(t._id, req.user));
});

async function resolveResumeStatus(ticket) {
  const isRestorable = (st) => st && STATUSES.includes(st) && !['Awaiting Information', 'Closed'].includes(st);
  if (isRestorable(ticket.previousStatus)) return ticket.previousStatus;
  const lastAwait = await TicketHistory.findOne({
    ticket: ticket._id,
    action: 'status_change',
    toStatus: 'Awaiting Information',
  }).sort({ createdAt: -1 }).lean();
  if (isRestorable(lastAwait?.fromStatus)) return lastAwait.fromStatus;
  return ticket.assignedTo ? 'Work In Progress' : 'Open';
}

exports.addComment = asyncHandler(async (req, res) => {
  const t = await Ticket.findById(req.params.id);
  if (!t) return res.status(404).json({ message: 'Ticket not found' });
  if (!canAccess(t, req.user)) return res.status(403).json({ message: 'You do not have access to this ticket' });
  if (t.status === 'Closed' && req.user.role !== 'admin') return res.status(400).json({ message: 'This ticket is closed and no longer accepts comments' });
  await Comment.create({ ticket: t._id, author: req.user._id, message: req.body.message });

  const me = idOf(req.user._id);
  const isCreator = idOf(t.createdBy) === me;
  const isSolver = !isCreator && (req.user.role === 'admin' || (t.assignedTo && idOf(t.assignedTo) === me) || isDeptMember(t, req.user));

  // First non-creator department responder to reply automatically claims an unassigned ticket.
  let claimed = false;
  if (!isCreator) {
    const resClaim = await tryAutoAssign(t, req.user, 'first reply');
    claimed = resClaim.claimed;
  }

  let autoStatusChange = null;
  if (isSolver && !['Awaiting Information', 'Resolved', 'Closed'].includes(t.status)) {
    // Solver replied -> wait for the ticket creator to respond.
    const previous = t.status;
    t.previousStatus = previous;
    t.status = 'Awaiting Information';
    await t.save();
    await TicketHistory.create({
      ticket: t._id,
      action: 'status_change',
      fromStatus: previous,
      toStatus: 'Awaiting Information',
      updatedBy: req.user._id,
      remarks: 'Awaiting reply from ticket creator',
    });
    autoStatusChange = { from: previous, to: 'Awaiting Information' };
  } else if (isCreator && t.status === 'Awaiting Information') {
    // Creator replied -> restore the status the ticket had before Awaiting Information.
    const resumeTo = await resolveResumeStatus(t);
    t.status = resumeTo;
    t.previousStatus = null;
    if (resumeTo === 'Resolved') { t.resolvedAt = t.resolvedAt || new Date(); t.closedAt = null; }
    else { t.resolvedAt = null; t.closedAt = null; }
    await t.save();
    await TicketHistory.create({
      ticket: t._id,
      action: 'status_change',
      fromStatus: 'Awaiting Information',
      toStatus: resumeTo,
      updatedBy: req.user._id,
      remarks: 'Restored after creator replied',
    });
    autoStatusChange = { from: 'Awaiting Information', to: resumeTo };
  }

  const title = autoStatusChange?.to === 'Awaiting Information'
    ? claimed
      ? `${t.ticketId} claimed by ${req.user.name} · Awaiting Information`
      : `Reply needed on ${t.ticketId} (Awaiting Information)`
    : autoStatusChange
      ? `${t.ticketId} replied by ${req.user.name} · now ${autoStatusChange.to}`
      : claimed
        ? `${t.ticketId} claimed by ${req.user.name}`
        : `New comment on ${t.ticketId}`;

  const payload = {
    title,
    message: `${req.user.name}: ${req.body.message.slice(0, 120)}`,
    ticket: t._id,
  };
  const recipients = [t.createdBy, t.assignedTo].map(idOf).filter((id) => id && id !== me);
  await notify(recipients, payload);
  if (req.user.role !== 'admin') await notifyAdmins(payload, me);
  if (claimed) {
    await notifyDepartment(
      t.department,
      { title: `${t.ticketId} assigned to ${req.user.name}`, message: `${req.user.name} replied and took ownership of this ticket.`, ticket: t._id },
      [me, t.createdBy]
    );
  } else if (isCreator && !t.assignedTo) {
    await notifyDepartment(t.department, payload, [me]);
  }
  res.status(201).json(await loadDetail(t._id, req.user));
});

exports.downloadAttachment = asyncHandler(async (req, res) => {
  const t = await Ticket.findById(req.params.id);
  if (!t) return res.status(404).json({ message: 'Ticket not found' });
  if (!canAccess(t, req.user)) return res.status(403).json({ message: 'You do not have access to this ticket' });
  // Only filenames recorded on THIS ticket can be served (no path traversal).
  const file = t.attachments.find((a) => a.filename === req.params.filename);
  if (!file) return res.status(404).json({ message: 'Attachment not found' });
  res.download(path.join(uploadDir, file.filename), file.originalName);
});

exports.adminStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const done = ['Resolved', 'Closed'];
  const [statusRows, deptRows, priorityRows, trendRows, activity, departments, resolvedClosedCount] = await Promise.all([
    Ticket.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ticket.aggregate([
      { $group: { _id: '$department', total: { $sum: 1 }, active: { $sum: { $cond: [{ $in: ['$status', done] }, 0, 1] } } } },
    ]),
    Ticket.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Ticket.aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, created: { $sum: 1 }, resolved: { $sum: { $cond: [{ $in: ['$status', done] }, 1, 0] } } } },
    ]),
    TicketHistory.find().sort({ createdAt: -1 }).limit(10).populate('ticket', 'ticketId subject').populate('updatedBy', 'name').lean(),
    Department.find().select('name isActive').lean(),
    Ticket.countDocuments({ status: 'Closed', resolvedAt: { $ne: null } }),
  ]);

  const byStatusMap = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  statusRows.forEach((r) => (byStatusMap[r._id] = r.count));
  const byPriorityMap = Object.fromEntries(PRIORITIES.map((p) => [p, 0]));
  priorityRows.forEach((r) => (byPriorityMap[r._id] = r.count));

  const deptMap = Object.fromEntries(deptRows.map((r) => [String(r._id), r]));
  const byDepartment = departments
    .filter((d) => d.isActive || deptMap[String(d._id)])
    .map((d) => ({ id: d._id, name: d.name, total: deptMap[String(d._id)]?.total || 0, active: deptMap[String(d._id)]?.active || 0 }))
    .sort((a, b) => b.total - a.total);

  const trendMap = Object.fromEntries(trendRows.map((r) => [r._id, r]));
  const trend = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    trend.push({ month: d.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }), created: trendMap[key]?.created || 0, resolved: trendMap[key]?.resolved || 0 });
  }

  const total = Object.values(byStatusMap).reduce((a, b) => a + b, 0);
  res.json({
    totals: {
      total,
      open: byStatusMap['Open'],
      inProgress: byStatusMap['Work In Progress'],
      awaitingInfo: byStatusMap['Awaiting Information'],
      onHold: byStatusMap['On Hold'],
      pending: byStatusMap['Awaiting Information'] + byStatusMap['On Hold'],
      resolved: byStatusMap['Resolved'],
      resolvedClosed: resolvedClosedCount,
      resolvedTotal: byStatusMap['Resolved'] + resolvedClosedCount,
      closed: byStatusMap['Closed'],
      done: byStatusMap['Resolved'] + byStatusMap['Closed'],
    },
    byStatus: Object.entries(byStatusMap).map(([name, value]) => ({ name, value })),
    byPriority: Object.entries(byPriorityMap).map(([name, value]) => ({ name, value })),
    byDepartment,
    trend,
    activity,
  });
});

exports.myStats = asyncHandler(async (req, res) => {
  const [myCounts, assigned, deptCounts] = await Promise.all([
    computeStatusCounts({ createdBy: req.user._id }),
    Ticket.countDocuments({ assignedTo: req.user._id, status: { $nin: ['Resolved', 'Closed'] } }),
    req.user.department ? computeStatusCounts({ department: new mongoose.Types.ObjectId(idOf(req.user.department)) }) : null,
  ]);
  res.json({
    total: myCounts.all,
    open: myCounts['Open'],
    inProgress: myCounts['Work In Progress'],
    awaitingInfo: myCounts['Awaiting Information'],
    onHold: myCounts['On Hold'],
    pending: myCounts['Pending'],
    resolved: myCounts['Resolved'],
    resolvedTotal: myCounts.ResolvedHistory,
    closed: myCounts['Closed'],
    awaitingMe: myCounts['Awaiting Information'],
    assigned,
    department: deptCounts
      ? {
          name: req.user.department.name || 'Department',
          total: deptCounts.all,
          open: deptCounts['Open'],
          inProgress: deptCounts['Work In Progress'],
          awaitingInfo: deptCounts['Awaiting Information'],
          onHold: deptCounts['On Hold'],
          pending: deptCounts['Pending'],
          resolved: deptCounts['Resolved'],
          resolvedTotal: deptCounts.ResolvedHistory,
          closed: deptCounts['Closed'],
        }
      : null,
  });
});
