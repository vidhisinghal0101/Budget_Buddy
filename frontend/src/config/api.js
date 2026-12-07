// API Configuration
// In production (Vercel), route /api/* to same-origin serverless functions (/api/[...path].js).
// In local dev, use VITE_API_URL or default to http://localhost:4000.
const API_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:4000')

export default API_URL
