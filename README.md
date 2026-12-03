# Meta Lead Ads → React Native

When someone submits a Meta lead form, the lead shows up right away in the app that's already open on the phone.

## How it works

1. A lead is submitted (I used Meta's Lead Ads Testing Tool).
2. Meta sends a webhook to my backend with the lead ID.
3. The backend checks the signature, then gets the lead details (name, email, phone) from the Graph API.
4. The backend sends the lead to the app over Socket.IO.
5. The app adds it to the top of the list.

```
Meta form → webhook → backend → Graph API → Socket.IO → app
```

## Folders

- `backend/` - Node + Express + Socket.IO
- `app/` - Expo (React Native) app

## Running it

### Backend

```
cd backend
npm install
cp .env.example .env
npm start
```

Fill in `.env`:

- `APP_SECRET` - from Meta app settings
- `PAGE_ACCESS_TOKEN` - Page token with `leads_retrieval`
- `VERIFY_TOKEN` - any string, same one you put in the Meta webhook setup
- `PORT` - 3000

Then in another terminal:

```
ngrok http 3000
```

### Meta setup

- Webhooks → Page → callback `https://<ngrok-url>/webhook` + verify token
- Subscribe to `leadgen`
- Subscribe the app to the Page (`POST /{page-id}/subscribed_apps?subscribed_fields=leadgen`)

### App

Create `app/.env`:

```
EXPO_PUBLIC_SERVER_URL=https://<ngrok-url>
```

```
cd app
npm install
npx expo start
```

Open it in Expo Go. Header should say LIVE.

### Test

Go to https://developers.facebook.com/tools/lead-ads-testing, pick the Page and form, click Create lead. It shows up in the app.

## Assumptions

- Leads come from the Lead Ads Testing Tool, no real ads.
- Backend is exposed with ngrok so Meta can reach it.
- Leads are kept in memory (last 50). Restarting the server clears them.
- One Page, one form.
- No login or database. It's just a PoC.
- The Meta app had to be switched to Live mode. In development mode Meta only sends test webhooks from the dashboard, not real leads.
- The Page had to be added to a business portfolio and given Leads Access for my user and the app, otherwise the webhook stays pending.
- Phone and laptop need to be on a network where they can see each other (I used my phone hotspot).
