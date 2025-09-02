import { createClient } from 'redis';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  try {
    const redisUrl = process.env.REDIS_URL;
    
    if (!redisUrl) {
      return res.status(500).json({ 
        error: 'No REDIS_URL environment variable found',
        env: Object.keys(process.env).filter(key => key.includes('REDIS'))
      });
    }

    const client = createClient({
      url: redisUrl
    });

    client.on('error', (err) => {
      console.log('Redis Client Error', err);
    });

    await client.connect();
    
    // Test setting and getting a value
    await client.set('test', 'hello');
    const value = await client.get('test');
    
    await client.disconnect();
    
    res.status(200).json({ 
      success: true,
      message: 'Redis connection successful',
      testValue: value,
      redisUrl: redisUrl.substring(0, 20) + '...' // Show first 20 chars for security
    });
    
  } catch (error) {
    res.status(500).json({ 
      error: 'Redis connection failed',
      details: error.message,
      stack: error.stack
    });
  }
}
