import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL } from '../src/utils/auth.js';

export const options = {
  stages: [
    { duration: '30s', target: 10  }, // warm up
    { duration: '1m',  target: 30  }, // ramp to normal load
    { duration: '1m',  target: 50  }, // ramp to high load
    { duration: '1m',  target: 100 }, // push to stress point
    { duration: '30s', target: 0   }, // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<5000'],
    http_req_failed: ['rate<0.10'],
  },
};

const HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

export default function () {
  const list = http.get(`${BASE_URL}/booking`, { headers: HEADERS });

  check(list, {
    'stress: list status 200': (r) => r.status === 200,
    'stress: response < 5s': (r) => r.timings.duration < 5000,
  });

  if (list.status === 200 && list.json().length > 0) {
    const bookings = list.json();
    const randomId = bookings[Math.floor(Math.random() * bookings.length)].bookingid;

    const get = http.get(`${BASE_URL}/booking/${randomId}`, { headers: HEADERS });
    check(get, { 'stress: get status 200': (r) => r.status === 200 });
  }

  sleep(0.5);
}
