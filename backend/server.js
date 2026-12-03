require('dotenv').config();

const crypto = require('node:crypto');
const express = require('express');
const http = require('node:http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const port = Number(process.env.PORT || 3000);
const apiVersion = process.env.GRAPH_API_VERSION || 'v27.0';

const recentLeads = [];
const inFlight = new Set();
const published = new Set();

app.use(express.json({
  limit: '1mb',
  verify: (req, res, body) => { req.rawBody = body; },
}));

app.get('/health', (req, res) => res.json({ ok: true }));

app.get('/webhook', (req, res) => {
  const query = new URL(req.originalUrl, 'http://localhost').searchParams;
  const isSubscribe = query.get('hub.mode') === 'subscribe';
  const tokenMatches = query.get('hub.verify_token') === process.env.VERIFY_TOKEN;

  if (isSubscribe && tokenMatches && process.env.VERIFY_TOKEN) {
    return res.status(200).send(query.get('hub.challenge'));
  }
  return res.sendStatus(403);
});

function hasValidSignature(req) {
  const signature = req.get('x-hub-signature-256') || '';
  const match = signature.match(/^sha256=([a-f0-9]{64})$/i);
  if (!match || !process.env.APP_SECRET || !req.rawBody) return false;

  const expected = crypto
    .createHmac('sha256', process.env.APP_SECRET)
    .update(req.rawBody)
    .digest();
  const received = Buffer.from(match[1], 'hex');

  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

function answerFor(fields, ...names) {
  const field = fields.find(item => names.includes(item.name));
  return field && field.values && field.values[0] ? field.values[0] : '';
}

async function publishLead(leadId) {
  if (inFlight.has(leadId) || published.has(leadId)) return;
  inFlight.add(leadId);

  try {
    if (!process.env.PAGE_ACCESS_TOKEN) throw new Error('PAGE_ACCESS_TOKEN is not set');

    const url = new URL('https://graph.facebook.com/' + apiVersion + '/' + encodeURIComponent(leadId));
    url.searchParams.set('fields', 'id,created_time,form_id,ad_id,field_data');
    url.searchParams.set('access_token', process.env.PAGE_ACCESS_TOKEN);

    const response = await fetch(url);
    if (!response.ok) {
      console.error('Graph API could not retrieve lead ' + leadId + ' (HTTP ' + response.status + ')');
      return;
    }

    const data = await response.json();
    const fields = data.field_data || [];
    const firstName = answerFor(fields, 'first_name');
    const lastName = answerFor(fields, 'last_name');
    const name = answerFor(fields, 'full_name', 'name') || [firstName, lastName].filter(Boolean).join(' ');

    const lead = {
      id: data.id,
      name: name || 'New lead',
      email: answerFor(fields, 'email', 'email_address'),
      phone: answerFor(fields, 'phone_number', 'phone', 'mobile_phone'),
      createdAt: data.created_time || new Date().toISOString(),
    };

    published.add(leadId);
    if (published.size > 500) published.delete(published.values().next().value);
    recentLeads.unshift(lead);
    recentLeads.splice(50);
    io.emit('lead:new', lead);
    console.log('Lead ' + leadId + ' sent to ' + io.engine.clientsCount + ' connected app(s)');
  } catch (error) {
    console.error('Could not publish lead ' + leadId + ': ' + error.message);
  } finally {
    inFlight.delete(leadId);
  }
}

app.post('/webhook', (req, res) => {
  if (!hasValidSignature(req)) return res.sendStatus(401);

  const leadIds = (req.body.entry || []).flatMap(entry =>
    (entry.changes || [])
      .filter(change => change.field === 'leadgen')
      .map(change => change.value && change.value.leadgen_id)
      .filter(Boolean)
  );

  res.sendStatus(200);
  setImmediate(() => leadIds.forEach(id => publishLead(String(id))));
});

io.on('connection', socket => {
  socket.emit('leads:initial', recentLeads);
});

server.listen(port, '0.0.0.0', () => {
  console.log('Lead server listening on port ' + port);
});

