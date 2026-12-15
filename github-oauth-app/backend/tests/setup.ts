process.env.NODE_ENV = 'test';
process.env.GITHUB_CLIENT_ID = 'test_client_id_12345';
process.env.GITHUB_CLIENT_SECRET = 'test_client_secret_67890';
process.env.GITHUB_CALLBACK_URL = 'http://localhost:5000/auth/github/callback';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.SESSION_SECRET = 'test_session_secret_key_for_vitest_only_at_least_32_chars';
