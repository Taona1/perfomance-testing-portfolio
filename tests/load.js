import http from 'k6/http';
import { check, sleep } from 'k6';
import { getAuthToken, BASE_URL } from '../src/utils/auth.js';

export const options = {
  stages: [
    { duration: '30s', target: 10 },  // ramp up to 10 VUs
    { duration: '1m',  target: 10 },  // hold at 10 VUs
    { duration: '30s', target: 0  },  // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<3000', 'p(99)<5000'],
    http_req_failed: ['rate<0.02'],
    checks: ['rate>0.90'],
  },
};

const HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

export default function () {
  // List all bookings
  const list = http.get(`${BASE_URL}/booking`, { headers: HEADERS });
  check(list, { 'list: status 200': (r) => r.status === 200 });

  if (list.status !== 200) {
    sleep(1);
    return;
  }

  const bookings = list.json();
  if (bookings.length === 0) {
    sleep(1);
    return;
  }

  // Fetch a random booking from the list
  const randomId = bookings[Math.floor(Math.random() * bookings.length)].bookingid;
  const get = http.get(`${BASE_URL}/booking/${randomId}`, { headers: HEADERS });
  check(get, {
    'get: status 200': (r) => r.status === 200,
    'get: has firstname': (r) => r.json('firstname') !== undefined,
    'get: response time < 2s': (r) => r.timings.duration < 2000,
  });

  // Create a booking
  const payload = JSON.stringify({
    firstname: 'Load',
    lastname: 'Test',
    totalprice: 50,
    depositpaid: false,
    bookingdates: { checkin: '2024-07-01', checkout: '2024-07-03' },
  });

  const create = http.post(`${BASE_URL}/booking`, payload, { headers: HEADERS });
  check(create, {
    'create: status 200': (r) => r.status === 200,
    'create: has id': (r) => r.json('bookingid') !== undefined,
  });

  sleep(1);
}
