import { chatHubUrl } from '../signalr';

describe('chatHubUrl', () => {
  it('puts the hub at the host root, without /api', () => {
    expect(chatHubUrl('https://apex-school-backend.onrender.com/api')).toBe('https://apex-school-backend.onrender.com/hubs/chat');
    expect(chatHubUrl('https://apex-school-backend.onrender.com/api/')).toBe('https://apex-school-backend.onrender.com/hubs/chat');
  });

  it('keeps a gateway base as is', () => {
    expect(chatHubUrl('http://localhost:5000')).toBe('http://localhost:5000/hubs/chat');
  });
});
