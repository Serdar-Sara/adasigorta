# Sigorta Frontend

Modern React frontend for the insurance management system.

## Features

- **Authentication**: Login and registration with role-based access
- **Admin Dashboard**: View and manage all customers
- **Customer Dashboard**: View and edit personal information
- **Modern UI**: Beautiful, responsive design with Tailwind CSS
- **Real-time Search**: Search customers by name, phone, or TC Kimlik No

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- Backend server running on `http://localhost:8080`

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173`

## Usage

### Registration
1. Click "yeni hesap oluşturun" on the login page
2. Fill in your details:
   - Username and password
   - Choose role (Customer or Admin)
   - For customers: fill in personal information (name, phone, TC Kimlik No, address)
3. Click "Kayıt Ol"

### Login
1. Enter your username and password
2. Click "Giriş Yap"
3. You'll be redirected to your dashboard based on your role

### Admin Dashboard
- View all customers in a searchable table
- Click "Detay" to view customer details in a modal
- Use the search bar to filter customers by name, phone, or TC Kimlik No

### Customer Dashboard
- View your personal information
- Click "Düzenle" to edit your details
- Save changes or cancel editing

## Technology Stack

- **React 19** - Frontend framework
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls
- **Tailwind CSS** - Utility-first CSS framework
- **Headless UI** - Accessible UI components
- **Heroicons** - Beautiful SVG icons

## API Endpoints

The frontend communicates with the following backend endpoints:

- `POST /api/auth/login` - User authentication
- `POST /api/auth/register` - User registration
- `GET /api/admin/users` - Get all users (admin only)
- `GET /api/customer/me` - Get current customer info
- `POST /api/customer` - Update customer info

## Project Structure

```
src/
├── components/          # Reusable UI components
│   └── Navbar.jsx      # Navigation bar
├── context/            # React context providers
│   └── AuthContext.jsx # Authentication context
├── pages/              # Page components
│   ├── LoginPage.jsx   # Login form
│   ├── RegisterPage.jsx # Registration form
│   ├── AdminDashboard.jsx # Admin dashboard
│   └── CustomerDashboard.jsx # Customer dashboard
├── App.jsx             # Main app component
└── index.css           # Global styles
```

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Customization

The application uses Tailwind CSS for styling. You can customize the design by:

1. Modifying the `tailwind.config.js` file
2. Adding custom CSS classes in `src/index.css`
3. Using Tailwind utility classes in components

## Security

- JWT tokens are stored in localStorage
- API calls include Authorization headers automatically
- Role-based access control implemented
- Form validation on both client and server side
