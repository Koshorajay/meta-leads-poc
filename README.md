# Meta Lead Ads → React Native

A small proof of concept: submit a test form in Meta's Lead Ads Testing Tool and the lead appears in the open Expo app.

## How it works

1. Meta sends a signed leadgen webhook to the backend with a lead ID.
2. The backend checks Meta's SHA-256 signature, acknowledges the webhook, then requests that lead's fields from the Graph API using the Page access token.
3. The backend emits the returned name, email, phone number, and timestamp over Socket.IO. The open app adds the lead to the top of its list.
4. Socket.IO reconnects if the app's connection drops. The server also keeps the latest 50 leads in memory and sends them when an app connects.

The Page token and app secret stay on the backend. The phone only connects to the backend URL.

## Assumptions and scope

- The integration uses a Meta Page and Instant Form that the developer can access, and the Meta Lead Ads Testing Tool is used for submissions. No live ads are needed.
- The backend runs on a public HTTPS URL so Meta can reach its webhook. For a local demo, expose port 3000 with ngrok.
- The phone and backend can reach each other. Use your computer's LAN address for a local phone, or a public HTTPS URL; localhost on a phone points to the phone itself.
- This demo holds up to 50 recent leads in server memory. They are cleared when the server restarts. It does not store or backfill leads.
- The webhook is acknowledged before the Graph API fetch finishes, to return promptly to Meta. A failed fetch is logged; durable retries and storage are outside this PoC.
- Development mode test leads work for the app/Page roles and permissions configured in Meta. A Page token with lead retrieval access and a subscribed Page are required.
- The sample is for a controlled demo. It has no user sign-in or persistent database.

## Requirements

- Node.js 20+
- ngrok (or another public HTTPS tunnel)
- Expo Go on an Android/iOS phone, or an Android/iOS simulator
- A Meta developer app with the Webhooks product, a Page, and an Instant Form

## Configure and run

### Backend

~~~sh
cd backend
npm install
~~~

If backend/.env does not exist yet, create it from the sample:

~~~sh
cp .env.example .env
~~~

Fill these values in backend/.env:

| Variable | Purpose |
| --- | --- |
| PORT | HTTP port (defaults to 3000) |
| APP_SECRET | App secret from Meta app settings; used to verify webhook signatures |
| PAGE_ACCESS_TOKEN | Page token with leads_retrieval and pages_manage_metadata access |
| VERIFY_TOKEN | A string you choose and enter in Meta's webhook setup |
| GRAPH_API_VERSION | Optional Graph API version (defaults to v27.0) |

Start the server in one terminal:

~~~sh
npm start
~~~

In a second terminal, expose it:

~~~sh
ngrok http 3000
~~~

In the Meta developer dashboard, configure **Webhooks → Page** with the tunnel's https://.../webhook URL and the same verify token. Subscribe to leadgen, then subscribe the app to the Page using its Page access token and pages_manage_metadata permission. See [Meta's Webhooks for Leads guide](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-leadgen/) for the Page subscription steps.

### React Native app

Create app/.env with the address the phone should use:

~~~sh
EXPO_PUBLIC_SERVER_URL=https://your-ngrok-host
~~~

For a local network, use http://YOUR_COMPUTER_LAN_IP:3000 instead. On a phone, localhost points to the phone itself. Restart Expo after changing this value.

~~~sh
cd app
npm install
npx expo start
~~~

Open the app and leave the **New leads** screen visible.

### Submit a test lead

Open [Meta's Lead Ads Testing Tool](https://developers.facebook.com/tools/lead-ads-testing/), select the Page and form, then create a test lead. The lead should appear in the app without touching the device.

## Demo notes

For the live demonstration, start with the app already open, submit one test lead in Meta's tool, and capture the lead appearing on the phone. The app shows the most recent 50 leads while the backend stays running.

