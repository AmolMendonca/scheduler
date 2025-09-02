import { createClient } from 'redis';

let client;

async function getRedisClient() {
  if (!client) {
    client = createClient({
      socket: {
        host: 'redis-11418.c114.us-east-1-4.ec2.redns.redis-cloud.com',
        port: 11418
      },
      username: 'default',
      password: 'OcUjZ06CUGkBUNnE4liqv64it7jDfXSS'
    });
    
    client.on('error', (err) => {
      console.log('Redis Client Error', err);
    });
    
    await client.connect();
  }
  return client;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { id } = req.query;

  if (req.method === 'GET') {
    try {
      const redis = await getRedisClient();
      const pollData = await redis.get(`poll:${id}`);
      
      if (!pollData) {
        return res.status(404).json({ error: 'Poll not found' });
      }

      const poll = JSON.parse(pollData);
      
      const availabilitySummary = {};
      
      if (poll.timeSlots) {
        poll.timeSlots.forEach(timeSlot => {
          availabilitySummary[timeSlot] = {
            count: 0,
            participants: []
          };
        });

        Object.values(poll.participants || {}).forEach(participant => {
          if (participant.selectedSlots) {
            participant.selectedSlots.forEach(slot => {
              if (availabilitySummary[slot]) {
                availabilitySummary[slot].count += 1;
                availabilitySummary[slot].participants.push(participant.name);
              }
            });
          }
        });
      }

      res.status(200).json({
        ...poll,
        availabilitySummary
      });
    } catch (error) {
      console.error('Get poll error:', error);
      res.status(500).json({ error: 'Failed to get poll', details: error.message });
    }
  } else if (req.method === 'PUT') {
    try {
      const { participantName, selectedSlots } = req.body;
      
      const redis = await getRedisClient();
      const pollData = await redis.get(`poll:${id}`);
      
      if (!pollData) {
        return res.status(404).json({ error: 'Poll not found' });
      }

      const poll = JSON.parse(pollData);
      
      const wasNewParticipant = !poll.participants[participantName];
      poll.participants[participantName] = {
        name: participantName,
        selectedSlots: Array.from(selectedSlots),
        updatedAt: new Date().toISOString()
      };

      if (wasNewParticipant) {
        poll.totalParticipants = (poll.totalParticipants || 0) + 1;
      }

      await redis.set(`poll:${id}`, JSON.stringify(poll));
      
      res.status(200).json({ success: true, poll });
    } catch (error) {
      console.error('Update poll error:', error);
      res.status(500).json({ error: 'Failed to update poll', details: error.message });
    }
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}
