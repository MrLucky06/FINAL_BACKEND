# Recipe API

Backend REST API for a recipe website with user authentication and personal recipe management.

## Technologies
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcrypt

## Features
- User registration and login
- JWT authentication
- Protected routes
- CRUD operations for recipes
- Each user can manage only their own recipes

## Installation
1. Clone the repository
2. Install dependencies
npm install

markdown
Копировать код
3. Create a `.env` file
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

markdown
Копировать код
4. Run the server
node server.js

sql
Копировать код

## API Endpoints

### Authentication (Public)
| Method | Endpoint | Description |
|------|---------|------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login user |

### User (Private)
| Method | Endpoint | Description |
|------|---------|------------|
| GET | /api/users/profile | Get user profile |
| PUT | /api/users/profile | Update user profile |

### Recipes (Private)
| Method | Endpoint | Description |
|------|---------|------------|
| POST | /api/recipes | Create recipe |
| GET | /api/recipes | Get all user recipes |
| GET | /api/recipes/:id | Get recipe by ID |
| PUT | /api/recipes/:id | Update recipe |
| DELETE | /api/recipes/:id | Delete recipe |

## Authentication
Protected endpoints require JWT token in the Authorization header:
Authorization: Bearer <token>

csharp
Копировать код

## Deployment
The application can be deployed on Render, Railway, or Replit using environment variables for sensitive data.

## Author
Daulet
