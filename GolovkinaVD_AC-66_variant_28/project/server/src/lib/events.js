const clients = new Map();
export function addRealtimeClient(userId, socket){const set=clients.get(userId)||new Set();set.add(socket);clients.set(userId,set);socket.on('close',()=>{set.delete(socket);if(!set.size)clients.delete(userId);});}
export function broadcastToUser(userId,payload){for(const socket of clients.get(userId)||[]){if(socket.readyState===1)socket.send(JSON.stringify(payload));}}
