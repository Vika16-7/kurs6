import client from 'prom-client';
export const metricsRegistry = new client.Registry();
client.collectDefaultMetrics({ register: metricsRegistry });
export const httpRequests = new client.Counter({ name: 'http_requests_total', help: 'Количество HTTP-запросов', labelNames: ['method', 'route', 'status'] });
export const httpDuration = new client.Histogram({ name: 'http_request_duration_seconds', help: 'Длительность HTTP-запросов', labelNames: ['method', 'route'], buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 5] });
metricsRegistry.registerMetric(httpRequests); metricsRegistry.registerMetric(httpDuration);
export function metricsMiddleware(req,res,next){const end=httpDuration.startTimer({method:req.method,route:req.route?.path||req.path});res.on('finish',()=>{end();httpRequests.inc({method:req.method,route:req.route?.path||req.path,status:String(res.statusCode)});});next();}
