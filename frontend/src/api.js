// Empty = same origin for bundled builds. Set REACT_APP_API_URL for a separate API.
export const API = (process.env.REACT_APP_API_URL || '').replace(/\/+$/, '');
