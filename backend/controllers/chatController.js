const Ticket = require('../models/Ticket');
const asyncHandler = require('../utils/asyncHandler');

const MODEL = () => process.env.OPENAI_MODEL || 'gpt-4o-mini';

async function buildUserTicketContext(user) {
  try {
    const isAdmin = user.role === 'admin';
    const scope = isAdmin
      ? {}
      : {
          $or: [
            { createdBy: user._id },
            { assignedTo: user._id },
            ...(user.department ? [{ department: user.department._id || user.department }] : []),
          ],
        };

    const [statusRows, recent] = await Promise.all([
      Ticket.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Ticket.find(scope)
        .select('ticketId subject status priority assignedTo createdAt')
        .populate('assignedTo', 'name')
        .populate('department', 'name')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    const counts = statusRows.reduce((acc, r) => {
      acc[r._id] = r.count;
      return acc;
    }, {});

    const recentSummary = recent.length
      ? recent
          .map((t) => {
            const ageDays =
              t.status !== 'Closed'
                ? Math.max(0, Math.floor((Date.now() - new Date(t.createdAt).getTime()) / 86400000))
                : 0;
            return `- ${t.ticketId} | "${t.subject}" | ${t.status} | ${t.priority} | Dept: ${t.department?.name || '-'} | Assigned: ${t.assignedTo?.name || 'Unassigned'}${ageDays >= 1 ? ` | Aging: ${ageDays}d` : ''}`;
          })
          .join('\n')
      : 'No tickets yet.';

    return `Live ${isAdmin ? 'organisation' : 'visible'} ticket counts: ${JSON.stringify(counts)}\nRecent visible tickets:\n${recentSummary}`;
  } catch {
    return 'Ticket summary temporarily unavailable.';
  }
}

exports.ask = asyncHandler(async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ message: 'UTKPL Bot is not configured yet. Please contact the administrator.' });
  }

  const raw = Array.isArray(req.body.messages) ? req.body.messages : [];
  const messages = raw
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1000) }))
    .filter((m) => m.content.length > 0);

  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ message: 'Please type a message first.' });
  }

  const ticketContext = await buildUserTicketContext(req.user);
  const roleLabel = req.user.role === 'admin' ? 'Administrator' : 'Employee';
  const deptLabel = req.user.department?.name || 'None';

  const systemPrompt = [
    'You are UTKPL Bot, the friendly, concise, helpful internal helpdesk AI assistant for United Tyrekrafts Pvt. Ltd. (Unitread Internal Ticketing System).',
    `Current user: ${req.user.name} (${roleLabel}, Department: ${deptLabel}).`,
    'Key app features you know:',
    '- Statuses: Open, Work In Progress, Awaiting Information, On Hold, Resolved, Closed.',
    '- When an employee creates a ticket for a department, both the Administrator and all linked department users are notified.',
    '- The first department user who replies or updates status is automatically assigned the ticket; other department users can still view it and see who owns it.',
    '- When a solver or admin posts a comment on an active ticket, it automatically switches to Awaiting Information until the ticket creator replies, which restores the previous status.',
    '- Ticket Aging increases by 1 every full 24 hours after creation until the ticket is Closed.',
    '- Attachments: up to 5 files, 2 MB each (images, PDF, Word, Excel, CSV, TXT).',
    '- Admins can assign/reassign tickets, manage users/departments, control each employee\'s sidebar menu access, and close Resolved tickets (Resolved still tracks closed resolved tickets).',
    'Rules: Answer briefly in plain, friendly language (under ~120 words unless asked for detail). Never invent tickets or reveal internal secrets, API keys, or other users\' private data.',
    ticketContext,
  ].join('\n');

  let oaRes;
  try {
    oaRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL(),
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        max_tokens: 450,
        temperature: 0.4,
      }),
    });
  } catch {
    return res.status(502).json({ message: 'Could not reach UTKPL Bot right now. Please try again shortly.' });
  }

  if (!oaRes.ok) {
    if (oaRes.status === 401) {
      return res.status(502).json({ message: 'UTKPL Bot API key is invalid or expired. Please contact the administrator.' });
    }
    if (oaRes.status === 429) {
      return res.status(429).json({ message: 'UTKPL Bot is busy right now. Please wait a moment and try again.' });
    }
    return res.status(502).json({ message: 'UTKPL Bot hit a temporary hiccup. Please try again.' });
  }

  const data = await oaRes.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    return res.status(502).json({ message: 'UTKPL Bot did not return a reply. Please try again.' });
  }
  res.json({ reply });
});
