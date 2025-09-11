# Chat Application Frontend

This is the frontend portion of the chat application built with React and Redux.

## Features

- Real-time messaging using Socket.IO
- WebRTC audio calls with call status indicators
- File sharing (images, videos, documents)
- Voice message recording and playback
- Emoji picker for messages
- Message reactions
- QR code session sharing
- Responsive design for mobile and desktop

## Tech Stack

- React.js
- Redux Toolkit for state management
- Socket.IO client for real-time communication
- WebRTC for peer-to-peer audio calls
- Styled Components for styling
- React Router for navigation
- React Toastify for notifications

## Project Structure

```
src/
├── components/         # Reusable UI components
│   ├── CallHandler.js          # WebRTC call handling
│   ├── IncomingCallUI.js       # Call notification UI
│   ├── MessageComponent.js     # Message rendering
│   └── PrivateRoute.js         # Authentication routes
├── pages/              # Application pages
│   ├── Chat.js                 # Main chat interface
│   ├── Home.js                 # Dashboard/home page
│   ├── Login.js                # Authentication
│   ├── Profile.js              # User profile
│   ├── QrScanner.js            # QR code scanner
│   └── Register.js             # User registration
├── services/           # API and socket services
│   ├── apiService.js           # REST API client
│   └── socketService.js        # Socket.IO client
├── store/              # Redux store and slices
│   ├── index.js                # Store configuration
│   └── slices/                 # Redux slices
│       ├── authSlice.js        # Authentication state
│       ├── callSlice.js        # Audio call state
│       ├── messageSlice.js     # Messages state
│       ├── sessionSlice.js     # Chat sessions state
│       └── userSlice.js        # User data state
├── App.js              # Main component with routes
└── index.js            # Entry point
```

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Installation

```bash
# Install dependencies
npm install

# Start development server
npm start
```

## Available Scripts

- `npm start` - Starts the development server
- `npm build` - Builds the app for production
- `npm test` - Runs tests
- `npm eject` - Ejects from create-react-app

## Key Components

### CallHandler
Manages WebRTC connections for audio calls, including:
- Stream management
- Peer connection
- Call UI with mute/end controls
- Call duration timer

### IncomingCallUI
Displays notifications for incoming calls with:
- Caller information
- Accept/reject buttons
- Call status messaging

### MessageComponent
Renders different types of messages:
- Text messages
- File attachments (images, videos, documents)
- Audio messages with player
- Call status messages (started, ended, missed)

## Environment Variables

Create a `.env` file in the frontend directory with:

```
REACT_APP_API_URL=http://localhost:5001
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
