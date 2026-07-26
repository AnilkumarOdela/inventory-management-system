# Inventory Management System - Frontend

A modern React + Vite frontend for the Inventory Management System with authentication, product management, and stock tracking.

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- React Router v6
- Axios
- Context API

## Features

- User authentication (Login/Register)
- Protected routes with JWT
- Dashboard with inventory statistics
- Product CRUD operations
- Stock management (In/Out/Update)
- Product search and filtering
- Responsive UI
- Stock history tracking

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local`:
   ```
   VITE_API_URL=http://localhost:5000/api
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

The frontend will be available at http://localhost:3000

## Build

```bash
npm run build
```

## Project Structure

```
frontend/
├── src/
│   ├── components/       # Reusable components
│   ├── context/          # Context API state management
│   ├── pages/            # Page components
│   ├── services/         # API services
│   ├── utils/            # Utility functions
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── index.html           # HTML template
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind CSS config
└── package.json         # Dependencies
```

## Pages

- `/login` - User login
- `/register` - User registration
- `/` - Dashboard
- `/products` - Product list
- `/add-product` - Add new product
- `/edit-product/:id` - Edit product
- `/product/:id` - Product details with stock history
- `/profile` - User profile

## API Integration

All API calls are handled through the `services` folder:
- `authService` - Authentication APIs
- `productService` - Product CRUD APIs
- `stockService` - Stock management APIs

## Authentication

- JWT tokens are stored in localStorage
- Axios interceptor automatically adds token to requests
- Protected routes redirect to login if token is missing
- Auto-logout on 401 response
