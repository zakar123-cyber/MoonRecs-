# MoonRecs - Quick Reference Guide

## 🚀 Quick Start Commands

```bash
# Install dependencies
npm install --legacy-peer-deps

# Seed database (first time only)
node seed-db.js

# Start both backend and frontend
npm start

# Start backend only
node server/server.js

# Start frontend only
npm run start:frontend

# Build for production
npm run build
```

---

## 🔐 Default Login Credentials

### Admin Account
```
Email: admin@moonrecs.com
Password: 123456
Role: admin
```

### Test User Account
```
Email: user@moonrecs.com
Password: 123456
Role: user
```

---

## 📡 API Quick Reference

### Base URL
```
Backend: http://localhost:5000
Frontend: http://localhost:3000
```

### Authentication Headers
```javascript
const headers = {
  'Authorization': `Bearer ${localStorage.getItem('token')}`
}
```

---

## 🎬 Common Operations

### 1. Add a New Movie (via TMDB)

**Frontend**: Admin Dashboard → Films Tab → "Import via API"

1. Enter your TMDB API key (get one at https://www.themoviedb.org/settings/api)
2. Search for movie name
3. Click movie from results
4. Review auto-populated form
5. Click "Save Movie"

**Backend Endpoint**:
```javascript
POST /movie
Headers: { Authorization: "Bearer <token>" }
Body: {
  title: "Movie Title",
  year: 2024,
  synopsis: "Description...",
  poster_path: "https://...",
  backdrop_path: "https://...",
  video_key: "YouTube_ID",
  genres: [28, 12],  // Genre IDs
  cast: [
    {
      name: "Actor Name",
      character: "Role",
      profile_path: "https://..."
    }
  ]
}
```

---

### 2. Search Movies

**Frontend**: Search page

**Backend**:
```javascript
GET /search/movie?query=inception
```

---

### 3. Get Recommendations

**Frontend**: Home page (after login)

**Backend**:
```javascript
GET /recommendations
Headers: { Authorization: "Bearer <token>" }
```

**Requirements**: User must have either:
- Rated movies with score ≥ 6, OR
- Selected preferred genres

---

### 4. Rate a Movie

**Frontend**: Movie detail page → Star rating

**Backend**:
```javascript
POST /movie/:id/rate
Headers: { Authorization: "Bearer <token>" }
Body: { rating: 8.5 }
```

---

### 5. Manage Genres (Admin)

**Frontend**: Admin Dashboard → Genre Tab

**Backend**:
```javascript
// List all genres
GET /genres/all
Headers: { Authorization: "Bearer <token>" }

// Add genre
POST /genre
Headers: { Authorization: "Bearer <token>" }
Body: { name: "Documentary" }

// Update genre
PUT /genre/:id
Headers: { Authorization: "Bearer <token>" }
Body: { name: "Updated Name" }

// Delete genre
DELETE /genre/:id
Headers: { Authorization: "Bearer <token>" }
```

---

### 6. Manage Actors (Admin)

**Frontend**: Admin Dashboard → Acteur Tab

**Backend**:
```javascript
// List all actors
GET /actors
Headers: { Authorization: "Bearer <token>" }

// Search actors
GET /actors?search=leonardo
Headers: { Authorization: "Bearer <token>" }

// Add actor
POST /actor
Headers: { Authorization: "Bearer <token>" }
Body: {
  name: "Leonardo DiCaprio",
  profile_path: "https://..."
}

// Update actor
PUT /actor/:elementId
Headers: { Authorization: "Bearer <token>" }
Body: {
  name: "Updated Name",
  profile_path: "https://..."
}

// Delete actor
DELETE /actor/:elementId
Headers: { Authorization: "Bearer <token>" }
```

---

## 🗄️ Database Queries (Neo4j Browser)

Access Neo4j Browser at your Neo4j instance URL.

### View All Movies
```cypher
MATCH (f:Film)
RETURN f
ORDER BY f.annee DESC
LIMIT 25
```

### View Movie with Genres and Cast
```cypher
MATCH (f:Film {titre: "Inception"})
OPTIONAL MATCH (f)-[:APPARTIENT_A]->(g:Genre)
OPTIONAL MATCH (f)-[:A_JOUE]->(a:Acteur)
RETURN f, collect(DISTINCT g) as genres, collect(DISTINCT a) as cast
```

### View All Users
```cypher
MATCH (u:User)
RETURN u.email, u.firstName, u.lastName, u.role
```

### Find User's Rated Movies
```cypher
MATCH (u:User {email: "user@moonrecs.com"})-[r:AIME]->(f:Film)
RETURN f.titre, r.note
ORDER BY r.note DESC
```

### Find Popular Genres
```cypher
MATCH (f:Film)-[:APPARTIENT_A]->(g:Genre)
RETURN g.nom as genre, count(f) as movieCount
ORDER BY movieCount DESC
```

### Create Index (Performance)
```cypher
CREATE INDEX film_id_index FOR (f:Film) ON (f.id);
CREATE INDEX user_email_index FOR (u:User) ON (u.email);
CREATE INDEX genre_id_index FOR (g:Genre) ON (g.id);
```

### Create Constraint
```cypher
CREATE CONSTRAINT user_email_unique FOR (u:User) REQUIRE u.email IS UNIQUE;
```

---

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check if .env exists
ls .env

# Verify environment variables
cat .env

# Check Neo4j connection
# Make sure NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD are correct
```

### Frontend can't connect to backend
```bash
# Ensure backend is running
# Check http://localhost:5000 in browser
# Should see "MoonRecs Backend is running!"

# Check CORS settings in server.js
# Current: app.use(cors()); // Allows all origins
```

### No movies showing
```bash
# Seed the database
node seed-db.js

# Check Neo4j browser
# Run: MATCH (f:Film) RETURN count(f)
# Should return 40
```

### "Invalid credentials" on login
- Email is case-insensitive
- Default password is `123456`
- Check user exists: `MATCH (u:User) RETURN u.email, u.role`

### Admin dashboard shows "Access Denied"
- User must have `role: "admin"`
- Log in with admin@moonrecs.com
- Check: `MATCH (u:User {email: "admin@moonrecs.com"}) RETURN u.role`

---

## 🔧 Common Modifications

### Change Server Port
**File**: `.env`
```
SERVER_PORT=5001
```

### Add New Genre
**Option 1**: Via Admin Dashboard → Genre Tab  
**Option 2**: Direct Neo4j query:
```cypher
CREATE (g:Genre {id: 99, nom: "Documentary"})
```

### Make User an Admin
```cypher
MATCH (u:User {email: "user@moonrecs.com"})
SET u.role = "admin"
RETURN u
```

### Reset User Password
```bash
# In Node.js console or create a script
const bcrypt = require('bcryptjs');
const newPassword = await bcrypt.hash('newpassword123', 10);
console.log(newPassword);

# Then in Neo4j:
MATCH (u:User {email: "user@moonrecs.com"})
SET u.password = "<hashed_password_from_above>"
```

### Clear All Data (Reset Database)
```cypher
MATCH (n) DETACH DELETE n
```

Then re-seed:
```bash
node seed-db.js
```

---

## 📊 Monitoring & Logs

### View Backend Logs
Backend logs appear in the terminal where you ran `npm start` or `node server/server.js`

**Log indicators**:
- `🔐 Login attempt for: ...` - Login attempts
- `✅ Password match for: ...` - Successful login
- `❌ Password mismatch for: ...` - Failed login
- `📍 /endpoint requested` - API endpoint accessed

### View Neo4j Logs
Check Neo4j Desktop logs or server logs at your Neo4j installation directory.

---

## 🔍 Testing Endpoints with curl

### Sign Up
```bash
curl -X POST http://localhost:5000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### Sign In
```bash
curl -X POST http://localhost:5000/auth/signin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@moonrecs.com",
    "password": "123456"
  }'

# Response includes token:
# {"token":"eyJhbGc...","user":{...}}
```

### Get Movies (Protected)
```bash
curl http://localhost:5000/admin/movies \
  -H "Authorization: Bearer <YOUR_TOKEN_HERE>"
```

### Add Movie (Admin)
```bash
curl -X POST http://localhost:5000/movie \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Movie",
    "year": 2024,
    "synopsis": "A test movie",
    "poster_path": "https://via.placeholder.com/500x750",
    "backdrop_path": "https://via.placeholder.com/1280x720",
    "video_key": "",
    "genres": [28],
    "cast": [
      {
        "name": "Test Actor",
        "character": "Main Character",
        "profile_path": "https://via.placeholder.com/185x278"
      }
    ]
  }'
```

---

## 📚 Useful Links

- **Neo4j Documentation**: https://neo4j.com/docs/
- **TMDB API Docs**: https://developers.themoviedb.org/3
- **React Documentation**: https://react.dev/
- **Express.js Guide**: https://expressjs.com/
- **JWT.io**: https://jwt.io/ (decode/verify JWT tokens)

---

## 💡 Tips & Best Practices

### For Development
1. Keep backend terminal visible to monitor API calls
2. Use Neo4j Browser to visualize graph data
3. Store TMDB API key in admin dashboard (saved to localStorage)
4. Test with dummy data before production

### For Production
1. Change JWT_SECRET to a strong random string
2. Restrict CORS to frontend domain only
3. Use environment-specific .env files
4. Enable HTTPS on both frontend and backend
5. Add rate limiting to prevent abuse
6. Implement proper logging (Winston, Morgan)
7. Set up database backups
8. Add monitoring (PM2, New Relic, etc.)

### Performance
1. Create database indexes (see Database Queries section)
2. Implement caching for frequent queries
3. Use pagination for large result sets
4. Optimize images (compress, use CDN)

---

## 🎯 Keyboard Shortcuts (Admin Dashboard)

- **Search Movies**: Focus search bar
- **ESC**: Close modals
- **Tab**: Navigate between tabs
- **Enter**: Submit forms

---

## 📝 Code Snippets

### Custom Hook for Auth
```typescript
// src/hooks/useAuth.ts
import { useAppSelector } from '../store/hooks';

export const useAuth = () => {
  const { user, loading } = useAppSelector(state => state.auth);
  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';
  
  return { user, loading, isAuthenticated, isAdmin };
};
```

### API Service Example
```typescript
// src/services/admin.ts
import axios from '../shared/axios';

export const adminService = {
  getMovies: () => axios.get('/admin/movies'),
  createMovie: (data) => axios.post('/movie', data),
  updateMovie: (id, data) => axios.put(`/movie/${id}`, data),
  deleteMovie: (id) => axios.delete(`/movie/${id}`),
};
```

---

## 🔑 Environment Variables Reference

```bash
# .env file

# Neo4j Database
NEO4J_URI=neo4j+s://xxxxx.databases.neo4j.io
NEO4J_USER=neo4j
NEO4J_PASSWORD=your-password-here

# JWT Authentication
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Server Configuration
SERVER_PORT=5000
```

**Security Note**: Never commit `.env` to version control! It's already in `.gitignore`.

---

## 🎨 Admin Dashboard Features

### Films Tab
- ✅ View all movies in table
- ✅ Search movies by title
- ✅ Manual entry form
- ✅ TMDB API import
- ✅ Edit movie details + cast
- ✅ Delete movies
- ✅ Poster/backdrop preview

### Acteurs Tab
- ✅ View all actors
- ✅ Search actors
- ✅ Add actor manually
- ✅ Import actor from TMDB
- ✅ Edit actor details
- ✅ Delete actors
- ✅ Profile image preview

### Genre Tab
- ✅ View all genres
- ✅ Add new genre
- ✅ Edit genre name
- ✅ Delete genre

### Users Tab
- ✅ View all users
- ✅ See user roles
- ✅ Delete users
- ⚠️ Edit user (backend ready, UI needs form)

---

*Quick Reference Guide v1.0*  
*Last Updated: January 10, 2026*
