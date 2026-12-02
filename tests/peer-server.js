import { PeerServer } from 'peer';

// Browser tests exercise real WebRTC with local signaling and synthetic microphones.
PeerServer({ host: '127.0.0.1', port: 4174, path: '/peerjs' });
