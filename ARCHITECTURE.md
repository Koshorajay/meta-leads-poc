# Architecture

## Parts

- **Meta**: the lead form, and it sends a webhook when a lead comes in
- **ngrok**: gives my laptop a public URL so Meta can reach the backend
- **Backend** (`backend/server.js`): Node + Express + Socket.IO
- **App** (`app/App.js`): Expo / React Native

## Flow

```
Lead form (Meta)
      |
      |  webhook (only the lead id)
      v
    ngrok
      |
      v
Backend (server.js) ----> Graph API
      |          <----   (name, email, phone)
      |
      |  Socket.IO "lead:new"
      v
App (App.js)
```

1. Someone submits the lead form.
2. Meta sends a webhook to `POST /webhook` with the lead id.
3. The backend checks the signature and replies 200.
4. The backend calls the Graph API with the lead id to get the answers.
5. The backend sends the lead to the app over Socket.IO.
6. The app adds it to the top of the list.

## Where in the code

**backend/server.js**
- `GET /webhook`: Meta's verify check
- `hasValidSignature`: checks the `X-Hub-Signature-256` header
- `POST /webhook`: gets the lead ids, replies 200
- `publishLead`: Graph API call, then `io.emit('lead:new')`
- `io.on('connection')`: sends `leads:initial` (last 50 leads)

**app/App.js**
- `useEffect`: opens the socket and listens for `leads:initial` and `lead:new`
- `connected`: shows Live / Offline
- `FlatList`: shows the leads
