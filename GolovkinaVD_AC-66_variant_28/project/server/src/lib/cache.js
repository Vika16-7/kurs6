import Redis from 'ioredis';
let redis;
export function getRedis(){if(!process.env.REDIS_URL)return null;if(!redis){redis=new Redis(process.env.REDIS_URL,{lazyConnect:true,maxRetriesPerRequest:1,retryStrategy:()=>null});redis.on('error',()=>{});}return redis;}
export async function cacheGet(key){try{const c=getRedis();if(!c)return null;if(c.status==='wait')await c.connect();const value=await c.get(key);return value?JSON.parse(value):null;}catch{return null;}}
export async function cacheSet(key,value,ttl=60){try{const c=getRedis();if(!c)return;if(c.status==='wait')await c.connect();await c.set(key,JSON.stringify(value),'EX',ttl);}catch{/* cache is optional; database remains source of truth */}}
