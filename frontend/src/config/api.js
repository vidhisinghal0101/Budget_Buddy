// API Configuration
// Uses VITE_API_URL when provided; in production without VITE_API_URL, uses same-origin (/api/...)
const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:4000')

export default API_URL
