# MoonRecs - Issues & Action Plan

**Project Health**: 🟢 **Good** (Production-ready foundation with minor issues)  
**Last Reviewed**: January 10, 2026  
**Status**: Running successfully

---

## 🚨 Critical Issues (Fix Immediately)

### 1. Duplicate Route Definition ⚠️
**File**: `server/server.js`  
**Lines**: 222-233 and 236-245  
**Issue**: `/admin/movies` endpoint is defined twice  
**Impact**: Second definition overrides first, potential confusion  
**Priority**: 🔴 **HIGH**

**Current Code**:
```javascript
// Line 222-233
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

// Line 236-245 (DUPLICATE)
app.get('/admin/movies', authenticateAdmin, async (req, res) => {
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.year DESC, n.titre ASC');
        const movies = result.map(mapFilm);
        res.json({ results: movies });
    } catch (e) {
        res.status(500).send(e.message);
    }
});
```

**Fix**:
```javascript
// Keep only one version (first one is better - has debug logs)
app.get('/admin/movies', authenticateAdmin, async (req, res) => {
    try {
        const result = await runQuery('MATCH (n:Film) RETURN n ORDER BY n.annee DESC, n.titre ASC');
        const movies = result.map(record => mapFilm(record));
        console.log(`[DEBUG] /admin/movies found ${movies.length} films`);
        res.json({ results: movies });
    } catch (e) {
        console.error(e);
        res.status(500).send(e.message);
    }
});
```

**Action**: Delete lines 236-245

---

## ⚠️ High Priority Issues (Fix Soon)

### 2. Missing Database Indexes
**File**: Neo4j Database  
**Issue**: No indexes on frequently queried fields  
**Impact**: Slow queries on large datasets  
**Priority**: 🟡 **MEDIUM-HIGH**

**Fix**: Run in Neo4j Browser:
```cypher
// Create indexes
CREATE INDEX film_id_index IF NOT EXISTS FOR (f:Film) ON (f.id);
CREATE INDEX user_email_index IF NOT EXISTS FOR (u:User) ON (u.email);
CREATE INDEX genre_id_index IF NOT EXISTS FOR (g:Genre) ON (g.id);

// Create constraints
CREATE CONSTRAINT user_email_unique IF NOT EXISTS FOR (u:User) REQUIRE u.email IS UNIQUE;
```

**Estimated Time**: 5 minutes  
**Impact**: Significant performance improvement

---

### 3. CORS Security Issue
**File**: `server/server.js` (line 10)  
**Issue**: CORS allows all origins  
**Impact**: Security vulnerability in production  
**Priority**: 🟡 **MEDIUM-HIGH** (Critical for production)

**Current Code**:
```javascript
app.use(cors());
```

**Fix** (for production):
```javascript
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? 'https://yourdomain.com' 
    : 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
```

**Action**: Add `NODE_ENV` to `.env` and update CORS config

---

### 4. Genre Selection UI Missing in Movie Form
**File**: `src/pages/Admin/Dashboard.tsx`  
**Issue**: Movie form shows genre IDs but no genre picker  
**Impact**: Admin must know genre IDs by heart  
**Priority**: 🟡 **MEDIUM**

**Current**: Text input showing `genres: [28, 878]`  
**Needed**: Multi-select checkboxes or dropdown

**Fix**: Add genre selector in movie form:
```tsx
// In MovieFormModal section
<div>
  <label className="block text-sm text-gray-400 mb-1">Genres</label>
  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 bg-[#2a2a2a] rounded border border-gray-700">
    {genres.map(g => (
      <label key={g.id} className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-1 rounded">
        <input
          type="checkbox"
          checked={formData.genres.includes(g.id)}
          onChange={(e) => {
            if (e.target.checked) {
              setFormData({ ...formData, genres: [...formData.genres, g.id] });
            } else {
              setFormData({ ...formData, genres: formData.genres.filter(id => id !== g.id) });
            }
          }}
          className="form-checkbox text-primary"
        />
        <span className="text-sm">{g.name}</span>
      </label>
    ))}
  </div>
</div>
```

**Estimated Time**: 30 minutes

---

## 📋 Medium Priority Issues (Nice to Have)

### 5. No Input Validation on Forms
**Files**: Various form components  
**Issue**: No client-side validation, server relies on backend  
**Impact**: Poor UX, unnecessary API calls  
**Priority**: 🟢 **MEDIUM**

**Fix**: Use Formik + Yup (already installed!)

**Example**:
```typescript
import * as Yup from 'yup';

const movieSchema = Yup.object({
  title: Yup.string().required('Title is required').min(1).max(200),
  year: Yup.number().required().min(1800).max(2100),
  synopsis: Yup.string().max(2000),
  poster_path: Yup.string().url('Must be valid URL'),
  genres: Yup.array().min(1, 'Select at least one genre'),
  cast: Yup.array().of(
    Yup.object({
      name: Yup.string().required(),
      character: Yup.string()
    })
  )
});
```

**Estimated Time**: 2 hours

---

### 6. No Pagination on Movie Lists
**Files**: Admin Dashboard, Explore page  
**Issue**: All movies loaded at once  
**Impact**: Performance issue with 100+ movies  
**Priority**: 🟢 **MEDIUM**

**Current**: `LIMIT 20` in queries (good)  
**Missing**: Pagination UI and offset/skip logic

**Fix**: Implement pagination:
```javascript
// Backend
app.get('/admin/movies', authenticateAdmin, async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const result = await runQuery(
        `MATCH (n:Film) 
         RETURN n 
         ORDER BY n.annee DESC 
         SKIP $skip 
         LIMIT $limit`,
        { skip, limit }
    );
    
    const countResult = await runQuery('MATCH (f:Film) RETURN count(f) as total');
    const total = countResult[0].get('total');
    
    res.json({
        results: movies,
        page,
        totalPages: Math.ceil(total / limit),
        total
    });
});
```

**Estimated Time**: 3 hours

---

### 7. Actor Duplicate Prevention
**File**: `server/server.js`  
**Issue**: Can create multiple actors with same name  
**Impact**: Data inconsistency  
**Priority**: 🟢 **MEDIUM**

**Current**: Uses `MERGE` on name (good!) but no uniqueness constraint  
**Fix**: Add constraint:
```cypher
CREATE CONSTRAINT actor_name_unique IF NOT EXISTS 
FOR (a:Acteur) REQUIRE a.nom IS UNIQUE;
```

**Note**: Might break if duplicate actors already exist. Check first:
```cypher
MATCH (a:Acteur)
WITH a.nom as name, count(a) as count
WHERE count > 1
RETURN name, count
```

**Estimated Time**: 30 minutes

---

### 8. No Image Upload Feature
**Files**: Admin Dashboard  
**Issue**: Only URL input for images  
**Impact**: Inconvenient for users without image hosting  
**Priority**: 🟢 **MEDIUM**

**Recommendation**: Integrate Cloudinary or AWS S3

**Example (Cloudinary)**:
```bash
npm install cloudinary multer
```

```javascript
// Backend
const cloudinary = require('cloudinary').v2;
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const upload = multer({ dest: 'uploads/' });

app.post('/upload/image', authenticateAdmin, upload.single('image'), async (req, res) => {
  try {
    const result = await cloudinary.uploader.upload(req.file.path);
    res.json({ url: result.secure_url });
  } catch (e) {
    res.status(500).send(e.message);
  }
});
```

**Estimated Time**: 4 hours

---

## 🔍 Low Priority Issues (Future Enhancements)

### 9. TV Show Support Stubbed
**Files**: Multiple  
**Issue**: TV show endpoints return empty arrays  
**Impact**: Feature not available  
**Priority**: 🔵 **LOW**

**Scope**: Large feature, requires:
- New TV node type in Neo4j
- Season/Episode relationships
- Updated UI components
- TMDB TV API integration

**Estimated Time**: 2-3 days

---

### 10. Bookmark Feature Not Implemented
**Files**: `server/server.js` (line 529-531)  
**Issue**: Returns empty array  
**Impact**: Feature not functional  
**Priority**: 🔵 **LOW**

**Current**:
```javascript
app.get('/user/bookmarks', authenticateToken, async (req, res) => {
    res.json({ results: [] });
});
```

**Fix**: Implement bookmark relationship:
```javascript
// Add bookmark
app.post('/movie/:id/bookmark', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const email = req.user.email;
    
    await runQuery(
        `MATCH (u:User {email: $email}), (f:Film {id: $id})
         MERGE (u)-[:BOOKMARKED]->(f)`,
        { email, id }
    );
    res.send('Bookmarked');
});

// Get bookmarks
app.get('/user/bookmarks', authenticateToken, async (req, res) => {
    const email = req.user.email;
    const result = await runQuery(
        'MATCH (u:User {email: $email})-[:BOOKMARKED]->(n:Film) RETURN n',
        { email }
    );
    res.json({ results: result.map(mapFilm) });
});

// Remove bookmark
app.delete('/movie/:id/bookmark', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const email = req.user.email;
    
    await runQuery(
        `MATCH (u:User {email: $email})-[r:BOOKMARKED]->(f:Film {id: $id})
         DELETE r`,
        { email, id }
    );
    res.send('Removed');
});
```

**Estimated Time**: 2 hours

---

### 11. Comments System Disabled
**Files**: Multiple  
**Issue**: Comments feature not implemented  
**Impact**: No community engagement  
**Priority**: 🔵 **LOW**

**Scope**: Requires:
- Comment node type
- User-Comment-Movie relationships
- UI components
- Moderation tools (for admin)

**Estimated Time**: 3-4 days

---

## 🎯 Recommended Action Plan

### Phase 1: Critical Fixes (Week 1)
**Total Time**: ~1 day

1. ✅ Fix duplicate `/admin/movies` route (5 min)
2. ✅ Add database indexes + constraints (10 min)
3. ✅ Update CORS configuration (15 min)
4. ✅ Add genre multi-select in movie form (30 min)
5. ✅ Add basic input validation (2 hours)
6. ✅ Testing & verification (3 hours)

**Deliverable**: Stable, secure admin dashboard

---

### Phase 2: Performance & UX (Week 2)
**Total Time**: ~2 days

1. ✅ Implement pagination (3 hours)
2. ✅ Add actor duplicate prevention (30 min)
3. ✅ Improve error handling (2 hours)
4. ✅ Add loading states & skeletons (2 hours)
5. ✅ Optimize queries (1 hour)
6. ✅ Add rate limiting (2 hours)

**Deliverable**: Performant, production-ready system

---

### Phase 3: Feature Enhancements (Weeks 3-4)
**Total Time**: ~5 days

1. ✅ Image upload integration (4 hours)
2. ✅ Implement bookmarks fully (2 hours)
3. ✅ Add user edit form in admin (2 hours)
4. ✅ Implement advanced filtering (3 hours)
5. ✅ Add export/import functionality (4 hours)
6. ✅ Mobile responsiveness improvements (1 day)

**Deliverable**: Feature-complete platform

---

### Phase 4: Quality & Scale (Month 2)
**Total Time**: ~2 weeks

1. ✅ Set up testing framework (2 days)
2. ✅ Write unit tests (3 days)
3. ✅ Write integration tests (2 days)
4. ✅ Add monitoring & logging (1 day)
5. ✅ Performance optimization (2 days)
6. ✅ Security audit (1 day)
7. ✅ Documentation update (1 day)

**Deliverable**: Production-grade application

---

## 📊 Issue Tracking

### By Priority
- 🔴 **Critical**: 1 issue
- 🟡 **High**: 3 issues
- 🟢 **Medium**: 5 issues
- 🔵 **Low**: 3 issues

**Total**: 12 identified issues

### By Status
- ⏳ **Pending**: 12
- 🔧 **In Progress**: 0
- ✅ **Resolved**: 0

---

## 🛠️ Quick Fix Checklist

Copy this checklist for tracking progress:

```
Critical Issues:
[ ] Fix duplicate /admin/movies route
[ ] Add database indexes
[ ] Update CORS configuration
[ ] Add genre multi-select UI

High Priority:
[ ] Implement input validation
[ ] Add pagination
[ ] Prevent actor duplicates
[ ] Add image upload

Medium Priority:
[ ] Implement bookmarks
[ ] Add user edit form
[ ] Improve error handling
[ ] Add rate limiting

Low Priority:
[ ] TV show support
[ ] Comments system
[ ] Advanced filtering
[ ] Export/import
```

---

## 📝 Testing Checklist

After fixes, verify:

```
Backend:
[ ] All endpoints respond correctly
[ ] Authentication works
[ ] Admin authorization works
[ ] Database queries are fast
[ ] No duplicate routes
[ ] CORS configured properly

Frontend:
[ ] Login/signup works
[ ] Movies load correctly
[ ] Admin dashboard accessible
[ ] Genre picker functional
[ ] Forms validate input
[ ] Images load properly

Database:
[ ] Indexes created
[ ] Constraints in place
[ ] No duplicate data
[ ] Relationships correct
[ ] Queries optimized

Security:
[ ] JWT properly configured
[ ] Passwords hashed
[ ] CORS restricted
[ ] Rate limiting active
[ ] Input sanitized
```

---

## 🚀 Deployment Checklist

Before going to production:

```
Code:
[ ] All critical issues fixed
[ ] Tests passing
[ ] Code reviewed
[ ] No console.logs in production build
[ ] Environment variables set

Database:
[ ] Backup strategy in place
[ ] Indexes created
[ ] Constraints added
[ ] Production data seeded

Security:
[ ] Strong JWT_SECRET
[ ] CORS whitelist configured
[ ] HTTPS enabled
[ ] Rate limiting active
[ ] Input validation everywhere

Infrastructure:
[ ] Monitoring set up
[ ] Logging configured
[ ] Error tracking (Sentry, etc.)
[ ] CDN for images
[ ] Database backup automated
```

---

## 📞 Support & Resources

### Issue Reporting
When reporting issues, include:
1. Steps to reproduce
2. Expected vs actual behavior
3. Screenshots/error messages
4. Environment (browser, OS)

### Contribution Guidelines
1. Create branch for each issue
2. Follow existing code style
3. Add tests for new features
4. Update documentation
5. Request code review

---

## 📈 Progress Tracking

### Week 1 Goals
- [ ] All critical issues resolved
- [ ] Database optimized
- [ ] Security hardened

### Week 2 Goals
- [ ] Pagination implemented
- [ ] UX improvements done
- [ ] Performance optimized

### Month 1 Goals
- [ ] All high + medium priority issues resolved
- [ ] Feature-complete admin dashboard
- [ ] Production-ready

### Month 2 Goals
- [ ] Testing complete
- [ ] Deployed to production
- [ ] Monitoring active

---

*Action Plan v1.0*  
*Created: January 10, 2026*  
*Next Review: Weekly*
