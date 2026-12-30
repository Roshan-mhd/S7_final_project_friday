# Deployment

The client is a Vite static site and the API is an Express server. They can be
deployed separately; configure the client to use the public API origin.

## API environment

Use Node.js 22 or newer for both the API and client build.

Copy `server/.env.example` to `server/.env` for local development. In production,
set these values in the hosting provider's secret/environment settings:

- `MONGO_URI`: MongoDB connection string.
- `JWT_SECRET`: a newly generated, private signing secret.
- `GEMINI_API_KEY`: Gemini API key.
- `IMAGEKIT_PRIVATE_KEY`: ImageKit private API key. Keep it server-side.
- `IMAGEKIT_URL_ENDPOINT`: URL endpoint from the ImageKit dashboard.
- `CLIENT_URLS`: comma-separated allowed client origins, without trailing
  slashes.
- `PORT`: supplied by most hosting providers.
- `MAX_FILE_SIZE`: optional upload limit in bytes (default 10 MiB).
- `LEGACY_UPLOAD_DIR`: optional path to old locally stored PDFs, if you need to
  keep serving documents uploaded before ImageKit was configured.

Keep `server/.env` out of Git. Do not reuse credentials that were exposed in a
local environment file; rotate them at their providers before deploying.

## Client environment

Set `VITE_API_BASE_URL` to the public API origin when building the client, for
example `https://api.example.com`. For local development, the default is
`http://localhost:5000`.

Build the client with `npm run build` in `client/friday` and publish
`client/friday/dist`. Run the API with `npm start` in `server`. Use HTTPS for
both public origins.

New PDFs are uploaded to ImageKit as private files and served through an
authenticated API endpoint that checks document ownership. Uploads are held in
memory while they are sent to ImageKit and processed; the API does not create or
write to an `uploads` directory. The ImageKit private key stays on the API
server; do not expose it to the client. Older documents stored locally still
need their original files and can use `LEGACY_UPLOAD_DIR`.
