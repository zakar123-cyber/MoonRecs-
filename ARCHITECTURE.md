# MoonRecs - System Architecture

## 🏛️ High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT BROWSER                         │
│                    http://localhost:3000                    │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  │ HTTP/AJAX (Axios)
                  │
┌─────────────────▼──────────────────────────────────────────┐
│              REACT FRONTEND (SPA)                          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  React 18 + TypeScript + TailwindCSS                 │  │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐     │  │
│  │  │   Redux    │  │   Router   │  │  Services  │     │  │
│  │  │   Store    │  │  (Pages)   │  │  (API)     │     │  │
│  │  └────────────┘  └────────────┘  └────────────┘     │  │
│  │                                                        │  │
│  │  Pages: Home, Auth, Profile, Admin, MovieInfo, etc.  │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────┬──────────────────────────────────────────┘
                  │
                  │ JWT Authentication
                  │ REST API Calls
                  │
┌─────────────────▼──────────────────────────────────────────┐
│          NODE.JS BACKEND (Express.js)                      │
│                http://localhost:5000                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Middleware Layer                                     │  │
│  │  - CORS                                               │  │
│  │  - JWT Authentication                                 │  │
│  │  - Admin Role Authorization                           │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  API Routes (39 endpoints)                           │  │
│  │  - Auth Routes (signup, signin, me)                  │  │
│  │  - Movie Routes (CRUD, rate, similar)                │  │
│  │  - User Routes (history, bookmarks, genres)          │  │
│  │  - Admin Routes (movies, users, genres, actors)      │  │
│  │  - Search & Discovery                                 │  │
│  │  - Recommendations (Hybrid Algorithm)                │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────┬──────────────────────────────────────────┘
                  │
                  │ Cypher Queries
                  │ Neo4j Driver
                  │
┌─────────────────▼──────────────────────────────────────────┐
│              NEO4J GRAPH DATABASE                          │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Nodes:                                               │  │
│  │  - Film (40 movies)                                   │  │
│  │  - Genre (11 genres)                                  │  │
│  │  - Acteur (multiple actors)                           │  │
│  │  - User (admin + users)                               │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Relationships:                                       │  │
│  │  - (Film)-[:APPARTIENT_A]->(Genre)                    │  │
│  │  - (Film)-[:A_JOUE]->(Acteur)                        │  │
│  │  - (User)-[:AIME {note}]->(Film)                     │  │
│  │  - (User)-[:LIKES_GENRE]->(Genre)                    │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                  ▲
                  │
     (Optional: seed-db.js for initial data)
```

---

## 🔐 Authentication Flow

```
┌──────────┐                                    ┌──────────┐
│  Client  │                                    │  Server  │
└────┬─────┘                                    └────┬─────┘
     │                                                │
     │  POST /auth/signup                             │
     │  { email, password, firstName, lastName }      │
     ├────────────────────────────────────────────────►
     │                                                │
     │            ◄── Password Hashing (bcrypt) ──    │
     │            ◄── Create User Node in Neo4j ──    │
     │                                                │
     │           201 Created                          │
     ◄────────────────────────────────────────────────┤
     │                                                │
     │  POST /auth/signin                             │
     │  { email, password }                           │
     ├────────────────────────────────────────────────►
     │                                                │
     │            ◄── Verify Password (bcrypt) ──     │
     │            ◄── Generate JWT Token ──           │
     │                                                │
     │  { token, user: {uid, email, role, ...} }      │
     ◄────────────────────────────────────────────────┤
     │                                                │
     │  ┌─────────────────────────────────┐           │
     │  │ Store token in localStorage     │           │
     │  └─────────────────────────────────┘           │
     │                                                │
     │  GET /auth/me                                  │
     │  Headers: { Authorization: "Bearer <token>" }  │
     ├────────────────────────────────────────────────►
     │                                                │
     │            ◄── Verify JWT ──                   │
     │            ◄── Fetch User from Neo4j ──        │
     │                                                │
     │  { uid, email, displayName, role }             │
     ◄────────────────────────────────────────────────┤
     │                                                │
```

---

## 🎬 Movie Management Flow (Admin)

```
┌──────────────┐          ┌──────────────┐          ┌──────────────┐
│    Admin     │          │   Backend    │          │    Neo4j     │
│  Dashboard   │          │   API        │          │   Database   │
└──────┬───────┘          └──────┬───────┘          └──────┬───────┘
       │                         │                         │
       │  "Import via TMDB"      │                         │
       │  ┌────────────────┐     │                         │
       │  │ Enter API Key  │     │                         │
       │  │ Search "Matrix"│     │                         │
       │  └────────────────┘     │                         │
       │                         │                         │
       │  TMDB API Request       │                         │
       ├──────────────────────────────────────┐            │
       │                         │             │            │
       │  ◄─── Movie Data ───────┘             │            │
       │  - Title, Year, Synopsis              │            │
       │  - Poster, Backdrop URLs              │            │
       │  - Trailer Key                        │            │
       │  - Genre IDs: [28, 878]               │            │
       │  - Cast: [{name, character, img}]     │            │
       │                         │             │            │
       │  Fill Form              │             │            │
       │  ┌────────────────┐     │             │            │
       │  │ Title: Matrix  │     │             │            │
       │  │ Year: 1999     │     │             │            │
       │  │ Cast: Keanu... │     │             │            │
       │  └────────────────┘     │             │            │
       │                         │             │            │
       │  Click "Save Movie"     │             │            │
       ├─────────────────────────►             │            │
       │  POST /movie            │             │            │
       │  {                      │             │            │
       │    title, year,         │             │            │
       │    genres: [28, 878],   │             │            │
       │    cast: [...]          │             │            │
       │  }                      │             │            │
       │                         │             │            │
       │                         │  1. Generate New ID       │
       │                         ├──────────────────────────►│
       │                         │  MATCH (f:Film)           │
       │                         │  RETURN max(f.id) + 1     │
       │                         │◄──────────────────────────┤
       │                         │  newId = 41               │
       │                         │                          │
       │                         │  2. Create Film Node      │
       │                         ├──────────────────────────►│
       │                         │  CREATE (f:Film {         │
       │                         │    id: "41",              │
       │                         │    titre: "Matrix",       │
       │                         │    annee: 1999,           │
       │                         │    ...                    │
       │                         │  })                       │
       │                         │◄──────────────────────────┤
       │                         │                          │
       │                         │  3. Link Genres           │
       │                         ├──────────────────────────►│
       │                         │  MATCH (f:Film {id:"41"}) │
       │                         │  MATCH (g:Genre {id:28})  │
       │                         │  MERGE (f)-[:APPARTIENT_A]│
       │                         │        ->(g)              │
       │                         │  (Repeat for 878)         │
       │                         │◄──────────────────────────┤
       │                         │                          │
       │                         │  4. Create/Link Actors    │
       │                         ├──────────────────────────►│
       │                         │  MERGE (a:Acteur {        │
       │                         │    nom: "Keanu Reeves"    │
       │                         │  })                       │
       │                         │  MERGE (f)-[:A_JOUE]->(a) │
       │                         │  SET r.role = "Neo"       │
       │                         │  (Repeat for all cast)    │
       │                         │◄──────────────────────────┤
       │                         │                          │
       │  ◄──── 201 Created ─────┤                          │
       │  { id: "41",           │                          │
       │    message: "Movie     │                          │
       │    created" }          │                          │
       │                         │                          │
       │  Refresh Movie List     │                          │
       ├─────────────────────────►                          │
       │  GET /admin/movies      │                          │
       │                         ├──────────────────────────►│
       │                         │  MATCH (n:Film)           │
       │                         │  RETURN n                 │
       │                         │  ORDER BY n.annee DESC    │
       │                         │◄──────────────────────────┤
       │                         │  [Film1, Film2, ...,      │
       │                         │   Film41 (Matrix)]        │
       │  ◄──── Movie List ──────┤                          │
       │                         │                          │
       │  Display Updated Table  │                          │
       │  ┌────────────────┐     │                          │
       │  │ 1. Inception   │     │                          │
       │  │ ...            │     │                          │
       │  │ 41. Matrix ✓   │     │                          │
       │  └────────────────┘     │                          │
       │                         │                          │
       │  Check Actors Tab       │                          │
       ├─────────────────────────►                          │
       │  GET /actors            │                          │
       │                         ├──────────────────────────►│
       │                         │  MATCH (a:Acteur)         │
       │                         │  RETURN a                 │
       │                         │◄──────────────────────────┤
       │                         │  [Keanu Reeves ✓, ...]    │
       │  ◄──── Actor List ──────┤                          │
       │                         │                          │
       │  "Keanu Reeves" appears!│                          │
       │  ✅ Auto-populated      │                          │
       │                         │                          │
```

---

## 🎯 Recommendation Algorithm Flow

```
┌──────────┐                  ┌──────────┐                  ┌──────────┐
│   User   │                  │  Backend │                  │  Neo4j   │
└────┬─────┘                  └────┬─────┘                  └────┬─────┘
     │                             │                             │
     │  1. User rates movies       │                             │
     ├─────────────────────────────►                             │
     │  POST /movie/:id/rate       │                             │
     │  { rating: 8.5 }            │                             │
     │                             ├─────────────────────────────►
     │                             │  MERGE (u:User)-[r:AIME]->(f:Film)
     │                             │  SET r.note = 8.5           │
     │                             ◄─────────────────────────────┤
     │                             │                             │
     │  2. User selects genres     │                             │
     ├─────────────────────────────►                             │
     │  POST /user/genres          │                             │
     │  { genreIds: [28, 878] }    │                             │
     │                             ├─────────────────────────────►
     │                             │  MERGE (u)-[:LIKES_GENRE]->(g:Genre)
     │                             │  SET u.hasSelectedGenres=true
     │                             ◄─────────────────────────────┤
     │                             │                             │
     │  3. Request recommendations │                             │
     ├─────────────────────────────►                             │
     │  GET /recommendations       │                             │
     │                             │                             │
     │                             │  Hybrid Query:              │
     │                             ├─────────────────────────────►
     │                             │                             │
     │                             │  // 1. Find genres from     │
     │                             │  //    rated movies (≥6)    │
     │                             │  MATCH (u)-[r:AIME]->(f)    │
     │                             │    -[:APPARTIENT_A]->(g1)   │
     │                             │  WHERE r.note >= 6          │
     │                             │                             │
     │                             │  // 2. Add user's selected  │
     │                             │  //    genres               │
     │                             │  MATCH (u)-[:LIKES_GENRE]   │
     │                             │         ->(g2)              │
     │                             │                             │
     │                             │  // 3. Combine & find movies│
     │                             │  WITH UNION genres          │
     │                             │  MATCH (g)<-[:APPARTIENT_A] │
     │                             │        -(rec:Film)          │
     │                             │  WHERE NOT (u)-[:AIME]      │
     │                             │         ->(rec)             │
     │                             │                             │
     │                             │  // 4. Score by overlap     │
     │                             │  RETURN rec, count(g)       │
     │                             │  ORDER BY count DESC        │
     │                             │  LIMIT 20                   │
     │                             │                             │
     │                             ◄─────────────────────────────┤
     │                             │  [Recommended Movies]       │
     │  ◄──── Recommendations ─────┤                             │
     │                             │                             │
     │  Display personalized       │                             │
     │  recommendations            │                             │
     │                             │                             │
```

---

## 📦 Frontend Component Hierarchy

```
App.tsx (Router)
│
├── Home
│   ├── Sidebar
│   ├── SearchBox
│   ├── SectionSlider (Popular)
│   ├── SectionSlider (Top Rated)
│   └── SectionSlider (Upcoming)
│
├── Auth
│   ├── SignInTab
│   │   └── Formik Form
│   └── SignUpTab
│       └── Formik Form
│
├── Profile
│   ├── Sidebar
│   ├── UserInfo
│   └── GenreSelector (if !hasSelectedGenres)
│
├── Admin Dashboard
│   ├── Sidebar
│   ├── TabBar (Films, Actors, Genres, Users)
│   ├── SearchBar (for Films/Actors)
│   ├── DataTable
│   │   ├── FilmTable
│   │   ├── ActorTable
│   │   ├── GenreTable
│   │   └── UserTable
│   ├── MovieFormModal
│   │   ├── BasicFields (Title, Year, Synopsis)
│   │   ├── MediaFields (Poster, Backdrop, Trailer)
│   │   └── CastEditor (Add/Edit/Remove cast)
│   └── TMDBSearchModal
│       ├── APIKeyInput
│       ├── SearchInput
│       └── ResultsList
│
├── MovieInfo
│   ├── Sidebar
│   ├── MovieHeader (Backdrop, Poster, Title)
│   ├── MovieDetails (Overview, Rating, Genres)
│   ├── TrailerSection
│   ├── CastSection
│   └── SimilarMovies
│
├── Explore
│   ├── Sidebar
│   ├── GenreFilter
│   └── InfiniteScroll MovieGrid
│
├── Search
│   ├── Sidebar
│   ├── SearchBar
│   └── SearchResults
│
└── History
    ├── Sidebar
    └── RatedMoviesList
```

---

## 🗂️ Database Schema (Neo4j)

```
┌─────────────────────────────────────────────────────────┐
│                      NODES                              │
└─────────────────────────────────────────────────────────┘

┌──────────────────┐
│    Film          │
├──────────────────┤
│ id: String       │──┐
│ titre: String    │  │
│ annee: Integer   │  │
│ synopsis: String │  │
│ poster: String   │  │
│ backdrop: String │  │
│ youtubeTrailer:  │  │
│   String         │  │
│ avgRating: Float │  │
└──────────────────┘  │
                      │
        [:APPARTIENT_A]─────┐
                      │     │
                      │     ▼
                      │  ┌──────────────────┐
                      │  │    Genre         │
                      │  ├──────────────────┤
                      │  │ id: Integer      │
                      │  │ nom: String      │
                      │  └──────────────────┘
                      │
        [:A_JOUE]─────┘
                      │
                      ▼
                  ┌──────────────────┐
                  │    Acteur        │
                  ├──────────────────┤
                  │ nom: String      │
                  │ profile_path:    │
                  │   String         │
                  └──────────────────┘

┌──────────────────┐
│    User          │
├──────────────────┤
│ id: String       │──┐
│ email: String    │  │
│ password: String │  │ (hashed)
│ firstName: String│  │
│ lastName: String │  │
│ role: String     │  │ ("user" or "admin")
│ hasSelectedGenres│  │
│   : Boolean      │  │
└──────────────────┘  │
                      │
         [:AIME {note}]─────┐
                      │     │
                      │     ▼
                      │  (Film)
                      │
      [:LIKES_GENRE]──┘
                      │
                      ▼
                   (Genre)


┌─────────────────────────────────────────────────────────┐
│                  RELATIONSHIPS                          │
└─────────────────────────────────────────────────────────┘

(Film)-[:APPARTIENT_A]->(Genre)
  └─ A film belongs to one or more genres

(Film)-[:A_JOUE]->(Acteur)
  └─ An actor appears in a film
  └─ Properties: { role: "Character Name" }

(User)-[:AIME { note: Float }]->(Film)
  └─ User has rated a film
  └─ note: Rating value (0-10)

(User)-[:LIKES_GENRE]->(Genre)
  └─ User has selected this genre as preference
```

---

## 🔄 Data Synchronization

### Actor Auto-Population Mechanism

When a movie is created/updated with cast:

```cypher
// For each actor in movie.cast:

MERGE (a:Acteur {nom: $actorName})
ON CREATE SET a.profile_path = $profilePath
ON MATCH SET a.profile_path = $profilePath

WITH a
MATCH (f:Film {id: $movieId})
MERGE (f)-[r:A_JOUE]->(a)
SET r.role = $characterName
```

**Result**: Actors are automatically created if they don't exist, or linked if they do!

---

## 📊 API Response Formats

### Movie Object
```json
{
  "id": "1",
  "title": "Inception",
  "original_title": "Inception",
  "name": "Inception",
  "overview": "Cobb, a skilled thief...",
  "release_date": "2010-01-01",
  "first_air_date": "2010-01-01",
  "poster_path": "https://image.tmdb.org/...",
  "backdrop_path": "https://image.tmdb.org/...",
  "vote_average": 8.8,
  "media_type": "movie",
  "genre_ids": [],
  "genres": [
    { "id": 28, "name": "Action" },
    { "id": 878, "name": "Science Fiction" }
  ]
}
```

### User Object
```json
{
  "uid": "admin_001",
  "email": "admin@moonrecs.com",
  "displayName": "User Admin",
  "photoURL": null,
  "role": "admin",
  "hasSelectedGenres": false
}
```

---

*Architecture Documentation v1.0*  
*Last Updated: January 10, 2026*
