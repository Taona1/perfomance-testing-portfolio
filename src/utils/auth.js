import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = 'https://restful-booker.herokuapp.com';

export function getAuthToken() {
  const res = http.post(
    `${BASE_URL}/auth`,
    JSON.stringify({ username: 'admin', password: 'password123' }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  check(res, { 'auth: status 200': (r) => r.status === 200 });

  return res.json('token');
}

export { BASE_URL };
