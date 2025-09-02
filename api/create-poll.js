import { createClient } from 'redis';
import { nanoid } from 'nanoid';

let client;

async function getRedisClient() {
  if (!client) {
    // Use the same connection config that works in test-redis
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

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { title, date, timeSlots, createdBy } = req.body;
    
    const pollId = nanoid(10);
    const poll = {
      id: pollId,
      title: title || 'Meeting Poll',
      date,
      timeSlots,
      createdBy,
      createdAt: new Date().toISOString(),
      participants: {},
      totalParticipants: 0
    };

    const redis = await getRedisClient();
    await redis.set(`poll:${pollId}`, JSON.stringify(poll));
    
    // Get the base URL from headers
    const protocol = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const baseUrl = `${protocol}://${host}`;
    
    res.status(201).json({ 
      success: true, 
      pollId,
      url: `${baseUrl}/poll/${pollId}`
    });
  } catch (error) {
    console.error('Create poll error:', error);
    res.status(500).json({ 
      error: 'Failed to create poll', 
      details: error.message
    });
  }
}
