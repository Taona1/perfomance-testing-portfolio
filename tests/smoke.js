import http from 'k6/http';
import { check, sleep } from 'k6';
import { getAuthToken, BASE_URL } from '../src/utils/auth.js';

export const options = {
  vus: 1,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.95'],
  },
};

export default function () {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };

  // Health check
  const ping = http.get(`${BASE_URL}/ping`);
  check(ping, { 'health: status 201': (r) => r.status === 201 });

  // Auth
  const token = getAuthToken();
  check(token, { 'auth: token received': (t) => t !== undefined && t.length > 0 });

  // List bookings
  const list = http.get(`${BASE_URL}/booking`, { headers });
  check(list, {
    'bookings: status 200': (r) => r.status === 200,
    'bookings: returns array': (r) => Array.isArray(r.json()),
    'bookings: not empty': (r) => r.json().length > 0,
  });

  // Create booking
  const payload = JSON.stringify({
    firstname: 'Perf',
    lastname: 'Test',
    totalprice: 100,
    depositpaid: true,
    bookingdates: { checkin: '2024-06-01', checkout: '2024-06-07' },
    additionalneeds: 'Breakfast',
  });

  const create = http.post(`${BASE_URL}/booking`, payload, { headers });
  check(create, {
    'create: status 200': (r) => r.status === 200,
    'create: has booking id': (r) => r.json('bookingid') !== undefined,
  });

  const bookingId = create.json('bookingid');

  // Get booking by ID
  const get = http.get(`${BASE_URL}/booking/${bookingId}`, { headers });
  check(get, {
    'get: status 200': (r) => r.status === 200,
    'get: correct firstname': (r) => r.json('firstname') === 'Perf',
  });

  sleep(1);
}
