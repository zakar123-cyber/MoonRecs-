const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const neo4j = require('neo4j-driver');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('MoonRecs Backend is running!');
});

// Configuration
const NEO4J_URI = process.env.NEO4J_URI;
const NEO4J_USER = process.env.NEO4J_USER;
const NEO4J_PASSWORD = process.env.NEO4J_PASSWORD;
const JWT_SECRET = process.env.JWT_SECRET;
const PORT = process.env.SERVER_PORT || 5000;

if (!NEO4J_URI || !NEO4J_USER || !NEO4J_PASSWORD || !JWT_SECRET) {
    console.error("Missing required environment variables in .env file");
    process.exit(1);
}

const driver = neo4j.driver(NEO4J_URI, neo4j.auth.basic(NEO4J_USER, NEO4J_PASSWORD));

// --- Helpers ---

async function runQuery(cql, params = {}) {
    const session = driver.session();
    try {
        const result = await session.run(cql, params);
        // console.log("runQuery success");
        return result && result.records ? result.records : [];
    } catch (e) {
        console.error("runQuery Error:", e);
        throw e;
    } finally {
        await session.close();
    }
}

function mapFilm(record) {
    const node = record.get('n').properties;
    const year = node.annee && node.annee.low ? node.annee.low : (node.annee || 2020);
    const id = node.id || 'unknown';
    const title = node.titre || node.nom || 'Untitled';
    const overview = node.synopsis || 'No description available.';
    const poster = node.poster || node.poster_path || null;
    const backdrop = node.backdrop || node.backdrop_path || null;

    return {
        id: id,
        title: title,
        original_title: title,
        name: title,
        overview: overview,
        release_date: `${year}-01-01`,
        first_air_date: `${year}-01-01`,
        poster_path: poster,
        backdrop_path: backdrop,
        vote_average: node.avgRating || 0,
        media_type: 'movie',
        genre_ids: [],
        genres: []
    };
}

// --- Middleware ---

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

// New Admin Middleware
async function authenticateAdmin(req, res, next) {
    authenticateToken(req, res, async () => {
        try {
            const records = await runQuery('MATCH (u:User {email: $email}) RETURN u', { email: req.user.email });
            if (records.length === 0) return res.sendStatus(403);
            const userNode = records[0].get('u').properties;

            // Allow if role is "admin"
            if (userNode.role === 'admin') {
                next();
            } else {
                res.status(403).send('Access denied. Admins only.');
            }
        } catch (e) {
            res.status(500).send(e.message);
        }
    });
}

// --- Auth Routes ---

app.post('/auth/signup', async (req, res) => {
    const { email, password, firstName, lastName } = req.body;
    if (!email || !password) return res.status(400).send('Email and password required');

    try {
        const existing = await runQuery('MATCH (u:User {email: $email}) RETURN u', { email });
        if (existing.length > 0) return res.status(409).send('User already exists');

        const hashedPassword = await bcrypt.hash(password, 10);
        const userId = require('crypto').randomUUID();

        await runQuery(
            'CREATE (u:User {id: $id, email: $email, password: $password, firstName: $firstName, lastName: $lastName, role: "user", hasSelectedGenres: false}) RETURN u',
            { id: userId, email, password: hashedPassword, firstName: firstName || '', lastName: lastName || '' }
        );

        res.status(201).send('User created');
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// ... (signin matches existing logic but we can clarify roles if needed in response) ...

app.post('/auth/signin', async (req, res) => {
    const { email, password } = req.body;
    console.log(`🔐 Login attempt for: '${email}'`);
    try {
        // Case insensitive search
        const records = await runQuery('MATCH (u:User) WHERE toLower(u.email) = toLower($email) RETURN u', { email });

        if (records.length === 0) {
            console.log(`❌ User not found: '${email}'`);
            return res.status(401).send('Invalid credentials');
        }

        const userNode = records[0].get('u').properties;
        const match = await bcrypt.compare(password, userNode.password);

        if (match) {
            console.log(`✅ Password match for: '${email}'`);
            const token = jwt.sign({ id: userNode.id, email: userNode.email }, JWT_SECRET, { expiresIn: '7d' });
            res.json({
                token,
                user: {
                    uid: userNode.id,
                    email: userNode.email,
                    displayName: `${userNode.lastName || ''} ${userNode.firstName || ''}`.trim(),
                    photoURL: null,
                    role: userNode.role || 'user',
                    hasSelectedGenres: userNode.hasSelectedGenres || false
                }
            });
        } else {
            console.log(`❌ Password mismatch for: '${email}'`);
            res.status(401).send('Invalid credentials');
        }
    } catch (e) {
        console.error('Login error:', e);
        res.status(500).send(e.message);
    }
});

app.get('/auth/me', authenticateToken, async (req, res) => {
    try {
        const records = await runQuery('MATCH (u:User {email: $email}) RETURN u', { email: req.user.email });
        if (records.length === 0) return res.sendStatus(404);
        const userNode = records[0].get('u').properties;
        res.json({
            uid: userNode.id,
            email: userNode.email,
            displayName: `${userNode.lastName || ''} ${userNode.firstName || ''}`.trim(),
            photoURL: null,
            role: userNode.role || 'user',
            hasSelectedGenres: userNode.hasSelectedGenres || false
        });
    } catch (e) {
        res.status(500).send(e.message);
    }
});

// --- Admin Routes (New) ---





// 1. Add Genre
app.post('/admin/genre', authenticateAdmin, async (req, res) => {
    const { id, name } = req.body;
    if (!id || !name) return res.status(400).send('ID and Name required for Genre');
    try {
        await runQuery('CREATE (g:Genre {id: $id, nom: $name}) RETURN g', { id: Number(id), name });
        res.status(201).send('Genre created');
    } catch (e) {
        res.status(500).send(e.message);
    }
});



// 3. Delete Movie
app.delete('/admin/movie/:id', authenticateAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await runQuery('MATCH (f:Film {id: $id}) DETACH DELETE f', { id });
        res.send('Movie deleted');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

// 4. Get All Movies (Admin)
app.get('/admin/movies', authenticateAdmin, async (req, res) => {
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.annee DESC, n.titre ASC');
        const movies = result.map(record => mapFilm(record));
        console.log(`[DEBUG] /admin/movies found ${movies.length} films:`);
        movies.forEach(m => console.log(` - ID: "${m.id}" | Title: "${m.title}"`));
        res.json({ results: movies });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// 4. Get All Movies (Admin)
app.get('/admin/movies', authenticateAdmin, async (req, res) => {
    try {
        // Return latest movies first
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.year DESC, n.titre ASC');
        const movies = result.map(mapFilm);
        res.json({ results: movies });
    } catch (e) {
        res.status(500).send(e.message);
    }
});


// --- Data Routes ---

app.get('/movie/popular', async (req, res) => {
    console.log('📍 /movie/popular requested');
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.avgRating DESC LIMIT 20');
        const movies = result.map(mapFilm);
        res.json({ results: movies, page: 1, total_pages: 1 });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

app.get('/movie/top_rated', async (req, res) => {
    console.log('📍 /movie/top_rated requested');
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.avgRating DESC LIMIT 20');
        const movies = result.map(mapFilm);
        res.json({ results: movies, page: 1, total_pages: 1 });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

app.get('/movie/upcoming', async (req, res) => {
    console.log('📍 /movie/upcoming requested');
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.annee DESC LIMIT 20');
        const movies = result.map(mapFilm);
        res.json({ results: movies, page: 1, total_pages: 1 });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

app.get('/trending/movie/day', async (req, res) => {
    console.log('📍 /trending/movie/day requested');
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n LIMIT 20');
        const movies = result.map(mapFilm);
        console.log(`✅ Returning ${movies.length} movies`);
        res.json({ results: movies, page: 1, total_pages: 1 });
    } catch (e) {
        console.error('❌ Error in /trending/movie/day:', e);
        res.status(500).send(e.message);
    }
});

app.get('/movie/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Try matching both string and integer IDs to be safe
        const result = await runQuery(
            'MATCH (n:Film) WHERE n.id = $id OR n.id = toInteger($id) OR n.id = toString($id) RETURN n',
            { id }
        );
        if (result.length === 0) return res.status(404).send('Not found');
        const film = mapFilm(result[0]);

        // Fetch genres
        const genreResult = await runQuery(
            'MATCH (n:Film)-[:APPARTIENT_A]->(g:Genre) WHERE n.id = $id OR n.id = toInteger($id) RETURN g',
            { id }
        );
        film.genres = genreResult.map(r => {
            const g = r.get('g').properties;
            return { id: g.id.low !== undefined ? g.id.low : g.id, name: g.nom || 'Unknown' };
        });

        res.json(film);
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.get('/movie/:id/credits', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await runQuery('MATCH (f:Film {id: $id})-[r:AIME|A_JOUE]-(a:Acteur) RETURN a, r.role as role LIMIT 20', { id });
        const cast = result.map(r => {
            const a = r.get('a').properties;
            return {
                id: a.id || 0,
                name: a.nom,
                profile_path: a.profile_path || null,
                character: r.get('role') || 'Actor'
            };
        });
        res.json({ cast, id: Number(id) });
    } catch (e) {
        res.json({ cast: [], id: Number(id) });
    }
});

app.get('/movie/:id/reviews', (req, res) => res.json({ results: [] }));
app.get('/movie/:id/videos', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await runQuery(
            'MATCH (n:Film) WHERE n.id = $id OR n.id = toInteger($id) RETURN n',
            { id }
        );

        if (result.length > 0) {
            const film = result[0].get('n').properties;
            const trailerKey = film.youtubeTrailer;

            if (trailerKey) {
                return res.json({
                    results: [
                        {
                            id: `${id}_trailer`,
                            iso_639_1: "en",
                            iso_3166_1: "US",
                            key: trailerKey,
                            name: `${film.titre} - Official Trailer`,
                            site: "YouTube",
                            size: 1080,
                            type: "Trailer"
                        }
                    ]
                });
            }
        }

        // Fallback if no trailer found
        res.json({ results: [] });
    } catch (e) {
        console.error(e);
        res.json({ results: [] });
    }
});

app.get('/movie/:id/similar', async (req, res) => {
    const { id } = req.params;
    try {
        const cql = `
            MATCH (f:Film)-[:APPARTIENT_A]->(g:Genre)<-[:APPARTIENT_A]-(rec:Film)
            WHERE (f.id = $id OR f.id = toInteger($id)) AND f <> rec
            RETURN rec, count(g) as overlap
            ORDER BY overlap DESC
            LIMIT 6
        `;
        const result = await runQuery(cql, { id });
        const movies = result.map(r => {
            const node = r.get('rec').properties;
            const year = node.annee && node.annee.low ? node.annee.low : (node.annee || 2020);
            return {
                id: node.id || 'unknown',
                title: node.titre || node.nom || 'Untitled',
                original_title: node.titre || node.nom || 'Untitled',
                name: node.titre || node.nom || 'Untitled',
                overview: node.synopsis || 'No description available.',
                release_date: `${year}-01-01`,
                first_air_date: `${year}-01-01`,
                poster_path: node.poster || null,
                backdrop_path: node.backdrop || null,
                vote_average: node.avgRating || 0,
                media_type: 'movie',
                genre_ids: [],
                genres: []
            };
        });
        res.json({ results: movies });
    } catch (e) {
        console.error(e);
        res.json({ results: [] });
    }
});

app.post('/movie/:id/rate', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { rating } = req.body;
    const email = req.user.email;

    try {
        await runQuery(
            `MATCH (u:User {email: $email}), (f:Film {id: $id})
             MERGE (u)-[r:AIME]->(f)
             SET r.note = $rating
             RETURN r`,
            { email, id, rating: parseFloat(rating) }
        );
        res.send('Rated');
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// Delete/remove rating (for toggle functionality)
app.delete('/movie/:id/rate', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const email = req.user.email;

    try {
        await runQuery(
            `MATCH (u:User {email: $email})-[r:AIME]->(f:Film)
             WHERE f.id = $id OR f.id = toInteger($id) OR f.id = toString($id)
             DELETE r`,
            { email, id }
        );
        res.send('Rating removed');
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// Get user's rating for a specific movie
app.get('/movie/:id/rating', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const email = req.user.email;

    try {
        const result = await runQuery(
            `MATCH (u:User {email: $email})-[r:AIME]->(f:Film)
             WHERE f.id = $id OR f.id = toInteger($id) OR f.id = toString($id)
             RETURN r.note as rating`,
            { email, id }
        );

        if (result.length > 0) {
            const rating = result[0].get('rating');
            res.json({ rating: rating });
        } else {
            res.json({ rating: null });
        }
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// Recommendations (Hybrid: Explicit Genre Selection + Rated Movies)
app.get('/recommendations', authenticateToken, async (req, res) => {
    const email = req.user.email;
    try {
        const cql = `
            MATCH (u:User {email: $email})
            // 1. Genres from explicitly liked movies (Rating > 5 implies 'like')
            OPTIONAL MATCH (u)-[r:AIME]->(:Film)-[:APPARTIENT_A]->(g1:Genre)
            WHERE r.note >= 6
            // 2. Genres explicitly selected by user
            OPTIONAL MATCH (u)-[:LIKES_GENRE]->(g2:Genre)
            
            WITH u, collect(distinct g1) + collect(distinct g2) as targetGenres
            UNWIND targetGenres as g
            
            // Find movies with these genres
            MATCH (g)<-[:APPARTIENT_A]-(n:Film)
            WHERE NOT (u)-[:AIME]->(n)
            
            RETURN n, count(g) as score
            ORDER BY score DESC
            LIMIT 20
        `;

        const result = await runQuery(cql, { email });
        const movies = result.map(mapFilm);
        res.json({ results: movies });

    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// Save User Genre Preferences
app.post('/user/genres', authenticateToken, async (req, res) => {
    const { genreIds } = req.body; // Array of IDs
    const email = req.user.email;

    if (!genreIds || !Array.isArray(genreIds)) return res.status(400).send('Invalid genres');

    try {
        await runQuery(
            `MATCH (u:User {email: $email})
             MATCH (g:Genre) WHERE g.id IN $genreIds
             MERGE (u)-[:LIKES_GENRE]->(g)
             SET u.hasSelectedGenres = true`,
            { email, genreIds }
        );
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// Reset User Genre Preferences
app.delete('/user/genres', authenticateToken, async (req, res) => {
    const email = req.user.email;
    try {
        await runQuery(
            `MATCH (u:User {email: $email})-[r:LIKES_GENRE]->(g)
             DELETE r
             SET u.hasSelectedGenres = false`,
            { email }
        );
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// User History (Rated Movies)
app.get('/user/history', authenticateToken, async (req, res) => {
    const email = req.user.email;
    try {
        const cql = `MATCH (u:User {email: $email})-[r:AIME]->(n:Film) RETURN n`;
        const result = await runQuery(cql, { email });
        const movies = result.map(mapFilm);
        res.json({ results: movies });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

// User Bookmarks (Empty for now)
app.get('/user/bookmarks', authenticateToken, async (req, res) => {
    res.json({ results: [] });
});


// Search & Discover
app.get('/genre/movie/list', async (req, res) => {
    try {
        const result = await runQuery('MATCH (g:Genre) RETURN g ORDER BY g.nom');
        const genres = result.map(r => {
            const g = r.get('g').properties;
            return { id: g.id.low !== undefined ? g.id.low : g.id, name: g.nom };
        });
        res.json({ genres });
    } catch (e) {
        res.status(500).send(e.message);
    }
});
app.get('/genre/tv/list', (req, res) => res.redirect('/genre/movie/list'));

app.get('/search/movie', async (req, res) => {
    const q = req.query.query;
    if (!q) return res.json({ results: [] });
    try {
        const result = await runQuery(
            'MATCH (n:Film) WHERE toLower(n.titre) CONTAINS toLower($q) RETURN n LIMIT 20',
            { q }
        );
        res.json({ results: result.map(mapFilm), page: 1, total_pages: 1 });
    } catch (e) {
        res.status(500).send(e.message);
    }
});
app.get('/search', async (req, res) => {
    const { q } = req.query;
    if (!q) return res.json({ results: [] });
    try {
        const result = await runQuery(
            'MATCH (n:Film) WHERE toLower(n.titre) CONTAINS toLower($q) RETURN n LIMIT 20',
            { q }
        );
        res.json({ results: result.map(mapFilm) });
    } catch (e) {
        res.status(500).send(e.message);
    }
});
app.get('/search/multi', (req, res) => res.redirect(`/search/movie?query=${req.query.query}`));
app.get('/search/tv', (req, res) => res.json({ results: [], page: 1, total_pages: 1 }));
app.get('/search/keyword', (req, res) => res.json({ results: [] }));


app.get('/genre/movie/list', async (req, res) => {
    try {
        const records = await runQuery('MATCH (g:Genre) RETURN g');
        const genres = records.map(r => ({ id: r.get('g').properties.id || 0, name: r.get('g').properties.nom || 'Genre' }));
        res.json({ genres });
    } catch (e) { res.json({ genres: [] }); }
});
app.get('/genre/tv/list', (req, res) => res.json({ genres: [] }));

app.get('/discover/movie', async (req, res) => {
    const genreId = req.query.with_genres;
    let cql = 'MATCH (n:Film) ';
    let params = {};
    if (genreId) {
        cql += '-[:APPARTIENT_A]->(g:Genre {id: $genreId}) ';
        params.genreId = neo4j.int(genreId);
    }
    cql += 'RETURN n LIMIT 20';
    try {
        const result = await runQuery(cql, params);
        res.json({ results: result.map(mapFilm), page: 1, total_pages: 1 });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});
app.get('/discover/tv', (req, res) => res.json({ results: [], page: 1, total_pages: 1 }));


app.get('/movie/popular', async (req, res) => {
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.avgRating DESC LIMIT 20');
        const movies = result.map(mapFilm);
        res.json({ results: movies, page: 1, total_pages: 1 });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

app.get('/movie/top_rated', async (req, res) => {
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.avgRating DESC LIMIT 20');
        const movies = result.map(mapFilm);
        res.json({ results: movies, page: 1, total_pages: 1 });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});

app.get('/movie/upcoming', async (req, res) => {
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.annee DESC LIMIT 20');
        const movies = result.map(mapFilm);
        res.json({ results: movies, page: 1, total_pages: 1 });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});
app.get('/trending/tv/day', (req, res) => res.json({ results: [], page: 1, total_pages: 1 }));
app.get('/tv/popular', (req, res) => res.json({ results: [] }));
app.get('/tv/top_rated', (req, res) => res.json({ results: [] }));
app.get('/tv/on_the_air', (req, res) => res.json({ results: [] }));
app.get('/trending/all/day', async (req, res) => {
    console.log('📍 /trending/all/day requested');
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n LIMIT 20');
        const movies = result.map(mapFilm);
        res.json({ results: movies, page: 1, total_pages: 1 });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});
app.get('/movie/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await runQuery(
            'MATCH (n:Film) WHERE n.id = $id OR n.id = toInteger($id) OR n.id = toString($id) RETURN n',
            { id }
        );
        if (result.length === 0) return res.status(404).send('Not found');

        let movie = mapFilm(result[0]);

        // Get Genres
        const genreRes = await runQuery(
            'MATCH (n:Film)-[:APPARTIENT_A]->(g:Genre) WHERE n.id = $id OR n.id = toInteger($id) OR n.id = toString($id) RETURN g',
            { id }
        );
        movie.genres = genreRes.map(r => ({
            id: r.get('g').properties.id,
            name: r.get('g').properties.nom
        }));

        res.json(movie);
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});
app.get('/movie/:id/translations', (req, res) => res.json({ translations: [] }));
app.get('/tv/:id', (req, res) => res.status(404).send('Not Found'));
app.get('/tv/:id/translations', (req, res) => res.json({ translations: [] }));


// --- Admin CRUD ---

app.delete('/movie/:id', authenticateToken, authenticateAdmin, async (req, res) => {
    const { id } = req.params;
    console.log(`🗑 Admin deleting movie: ${id}`);
    try {
        await runQuery(
            'MATCH (n:Film) WHERE n.id = $id OR n.id = toInteger($id) OR n.id = toString($id) DETACH DELETE n',
            { id }
        );
        res.send('Deleted');
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});



app.post('/movie', authenticateToken, authenticateAdmin, async (req, res) => {
    const m = req.body;
    try {
        // 1. Get Max ID
        const idRes = await runQuery('MATCH (n:Film) RETURN toInteger(n.id) as id ORDER BY id DESC LIMIT 1');
        let newId = 1;
        if (idRes.length > 0) {
            const lastId = idRes[0].get('id');
            newId = (lastId.low !== undefined ? lastId.low : lastId) + 1;
        }
        const id = String(newId);

        // 1. Create Film Node
        await runQuery(
            `CREATE (f:Film {
                id: $id, 
                titre: $title, 
                annee: $year, 
                synopsis: $synopsis,
                poster: $poster,
                backdrop: $backdrop,
                youtubeTrailer: $youtubeTrailer,
                avgRating: 0.0
            }) RETURN f`,
            {
                id: id,
                title: m.title,
                year: neo4j.int(m.year || new Date().getFullYear()),
                synopsis: m.overview || m.synopsis || '',
                poster: m.poster_path || m.poster || '',
                backdrop: m.backdrop_path || m.backdrop || '',
                youtubeTrailer: m.video_key || m.youtubeTrailer || ''
            }
        );

        // 2. Link Genres
        if (m.genres && Array.isArray(m.genres) && m.genres.length > 0) {
            console.log(`🔗 Linking genres: ${m.genres.join(', ')}`);
            for (const gId of m.genres) {
                await runQuery(
                    `MATCH (f:Film {id: $movieId}), (g:Genre {id: $genreId})
                     MERGE (f)-[:APPARTIENT_A]->(g)`,
                    { movieId: id, genreId: Number(gId) }
                );
            }
        }

        // 3. Link Cast (Actors)
        if (m.cast && Array.isArray(m.cast) && m.cast.length > 0) {
            console.log(`🎭 Linking cast: ${m.cast.length} actors`);
            for (const actor of m.cast) {
                // Ensure actor exists or create
                await runQuery(
                    `MERGE (a:Acteur {nom: $name})
                     ON CREATE SET a.profile_path = $profile_path
                     ON MATCH SET a.profile_path = $profile_path
                     WITH a
                     MATCH (f:Film {id: $movieId})
                     MERGE (f)-[r:A_JOUE]->(a)
                     SET r.role = $character`,
                    {
                        movieId: id,
                        name: actor.name.trim(),
                        profile_path: actor.profile_path || '',
                        character: actor.character || 'Actor'
                    }
                );
            }
        }

        console.log(`✅ Movie created: ${m.title} (${id})`);
        res.status(201).json({ id, message: "Movie created" });
    } catch (e) {
        console.error("❌ Error creating movie:", e);
        res.status(500).send(e.message);
    }
});

// --- User CRUD ---
app.get('/users', authenticateToken, authenticateAdmin, async (req, res) => {
    try {
        const result = await runQuery('MATCH (u:User) RETURN u');
        const users = result.map(r => {
            const u = r.get('u').properties;
            // Exclude password
            const { password, ...userWithoutPass } = u;
            return userWithoutPass;
        });
        res.json(users);
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.put('/user/:id', authenticateToken, authenticateAdmin, async (req, res) => {
    const { id } = req.params; // email or id
    const { firstName, lastName, role } = req.body;
    try {
        await runQuery(
            'MATCH (u:User {id: $id}) SET u.firstName = $firstName, u.lastName = $lastName, u.role = $role RETURN u',
            { id, firstName, lastName, role }
        );
        res.send('User updated');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.delete('/user/:id', authenticateToken, authenticateAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await runQuery('MATCH (u:User {id: $id}) DETACH DELETE u', { id });
        res.send('User deleted');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

// --- Genre CRUD ---
app.get('/genres/all', authenticateToken, authenticateAdmin, async (req, res) => {
    try {
        const result = await runQuery('MATCH (g:Genre) RETURN g ORDER BY g.nom');
        const genres = result.map(r => {
            const g = r.get('g').properties;
            return { id: g.id.low !== undefined ? g.id.low : g.id, name: g.nom };
        });
        res.json(genres);
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.post('/genre', authenticateToken, authenticateAdmin, async (req, res) => {
    const { name } = req.body;
    try {
        // Simple ID generation
        const idRes = await runQuery('MATCH (g:Genre) RETURN g.id as id ORDER BY id DESC LIMIT 1');
        let newId = 1000;
        if (idRes.length > 0) {
            const lastId = idRes[0].get('id');
            newId = (lastId.low !== undefined ? lastId.low : lastId) + 1;
        }
        await runQuery('CREATE (g:Genre {id: $id, nom: $name})', { id: newId, name });
        res.json({ id: newId, name });
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.put('/genre/:id', authenticateToken, authenticateAdmin, async (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    try {
        await runQuery('MATCH (g:Genre) WHERE g.id = toInteger($id) OR g.id = $id SET g.nom = $name', { id, name });
        res.send('Genre updated');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.delete('/genre/:id', authenticateToken, authenticateAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await runQuery('MATCH (g:Genre) WHERE g.id = toInteger($id) OR g.id = $id DETACH DELETE g', { id });
        res.send('Genre deleted');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

// --- Actor CRUD ---
app.get('/actors', authenticateToken, authenticateAdmin, async (req, res) => {
    const { search } = req.query;
    try {
        let cql = 'MATCH (a:Acteur) RETURN a, elementId(a) as eid ORDER BY a.nom LIMIT 1000';
        let params = {};
        if (search) {
            cql = 'MATCH (a:Acteur) WHERE toLower(a.nom) CONTAINS toLower($search) RETURN a, elementId(a) as eid ORDER BY a.nom LIMIT 1000';
            params = { search };
        }
        const result = await runQuery(cql, params);
        const actors = result.map(r => {
            const a = r.get('a').properties;
            return { ...a, elementId: r.get('eid') };
        });
        res.json(actors);
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.post('/actor', authenticateToken, authenticateAdmin, async (req, res) => {
    const { name, profile_path } = req.body;
    try {
        await runQuery('CREATE (a:Acteur {nom: $name, profile_path: $profile_path})', { name, profile_path });
        res.send('Actor created');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.put('/actor/:id', authenticateToken, authenticateAdmin, async (req, res) => {
    const { id } = req.params; // elementId
    const { name, profile_path } = req.body;
    try {
        // Use elementId to match
        await runQuery('MATCH (a:Acteur) WHERE elementId(a) = $id SET a.nom = $name, a.profile_path = $profile_path', { id, name, profile_path });
        res.send('Actor updated');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.delete('/actor/:id', authenticateToken, authenticateAdmin, async (req, res) => {
    const { id } = req.params; // elementId
    try {
        await runQuery('MATCH (a:Acteur) WHERE elementId(a) = $id DETACH DELETE a', { id });
        res.send('Actor deleted');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

// --- Movie Update ---
app.put('/movie/:id', authenticateToken, authenticateAdmin, async (req, res) => {
    const { id } = req.params;
    const m = req.body;
    try {
        // 1. Update basic fields
        await runQuery(
            `MATCH (f:Film) WHERE f.id = $id OR f.id = toInteger($id) OR f.id = toString($id)
             SET f.titre = $title, f.annee = $year, f.synopsis = $synopsis, 
                 f.poster = $poster, f.backdrop = $backdrop, f.youtubeTrailer = $youtubeTrailer`,
            {
                id,
                title: m.title,
                year: neo4j.int(m.year),
                synopsis: m.overview || m.synopsis || '',
                poster: m.poster_path || m.poster || '',
                backdrop: m.backdrop_path || m.backdrop || '',
                youtubeTrailer: m.video_key || m.youtubeTrailer || ''
            }
        );

        // 2. Update Genres (Clear old, add new)
        if (m.genres) {
            await runQuery('MATCH (f:Film)-[r:APPARTIENT_A]->(g:Genre) WHERE f.id = $id OR f.id = toInteger($id) DELETE r', { id });
            for (const gId of m.genres) {
                await runQuery(
                    `MATCH (f:Film), (g:Genre {id: $genreId}) 
                     WHERE f.id = $id OR f.id = toInteger($id)
                     MERGE (f)-[:APPARTIENT_A]->(g)`,
                    { id, genreId: Number(gId) }
                );
            }
        }

        // 3. Update Cast (Clear old, add new)
        if (m.cast) {
            await runQuery('MATCH (f:Film)-[r:A_JOUE]-(a:Acteur) WHERE f.id = $id OR f.id = toInteger($id) DELETE r', { id });
            for (const actor of m.cast) {
                await runQuery(
                    `MERGE (a:Acteur {nom: $name})
                     ON CREATE SET a.profile_path = $profile_path
                     ON MATCH SET a.profile_path = $profile_path
                     WITH a
                     MATCH (f:Film) WHERE f.id = $id OR f.id = toInteger($id)
                     MERGE (f)-[r:A_JOUE]->(a)
                     SET r.role = $character`,
                    {
                        id,
                        name: actor.name.trim(),
                        profile_path: actor.profile_path || '',
                        character: actor.character || 'Actor'
                    }
                );
            }
        }
        res.send('Movie updated');
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});


app.listen(PORT, () => {
    console.log(`MoonRecs Backend running on http://localhost:${PORT}`);
});
