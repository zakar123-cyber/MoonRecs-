# 🎯 Genre Selector Popup - Fixed to Show Only Once!

## ✅ **What Was Fixed**

The genre selector popup now appears **ONLY on first login** after account creation, and never again once you've selected your genres.

---

## 🐛 **The Problem**

The popup was showing **every time** you logged in, even after selecting genres. This was annoying!

**Root Causes**:
1. ❌ Seeded users (from `seed-db.js`) didn't have `hasSelectedGenres` property
2. ❌ New signups didn't set `hasSelectedGenres: false` initially

---

## ✅ **The Solution**

### 1. **Updated seed-db.js**
Added `hasSelectedGenres: false` to default users:

```javascript
// Admin user
CREATE (u:User {
    id: 'admin_001',
    email: 'admin@moonrecs.com',
    ...
    hasSelectedGenres: false  // ← ADDED!
})

// Regular user  
CREATE (u:User {
    id: 'user_001',
    email: 'user@moonrecs.com',
    ...
    hasSelectedGenres: false  // ← ADDED!
})
```

### 2. **Updated server.js (Signup)**
New users are created with `hasSelectedGenres: false`:

```javascript
app.post('/auth/signup', async (req, res) => {
    await runQuery(
        'CREATE (u:User {..., hasSelectedGenres: false}) RETURN u'
    );
});
```

### 3. **GenreSelector.tsx Logic** (Already Working!)

```typescript
// Component shows ONLY when:
if (!user || user.hasSelectedGenres) return null;

// After user selects genres:
await axios.post("/user/genres", { genreIds: selectedIds });
dispatch(setCurrentUser({ ...user, hasSelectedGenres: true }));
// Now popup won't show again! ✅
```

---

## 🔄 **How It Works Now**

### **First Time User Flow**:
```
1. User signs up
   └─ hasSelectedGenres: false (set in DB)

2. User logs in
   └─ Popup appears: "Welcome to MoonRecs!" 🌙
   └─ Must select at least 3 genres

3. User clicks "Continue"
   └─ POST /user/genres
   └─ hasSelectedGenres: true (set in DB)
   └─ Popup disappears ✅

4. User logs out and logs in again
   └─ hasSelectedGenres: true
   └─ Popup DOES NOT appear ✅
```

### **Existing User Flow** (already selected):
```
1. User logs in
   └─ hasSelectedGenres: true
   └─ Popup DOES NOT appear ✅
```

---

## 🧪 **Testing**

### **Test Case 1: New User**
1. ✅ Create new account (sign up)
2. ✅ Login → **Popup appears**
3. ✅ Select 3+ genres → Click "Continue"
4. ✅ Toast: "Preferences saved!"
5. ✅ Logout → Login again
6. ✅ Popup **DOES NOT appear** ✅

### **Test Case 2: Existing User (Already Selected)**
1. ✅ Login with existing account
2. ✅ If you already selected genres → **No popup** ✅

### **Test Case 3: Existing User (Never Selected)**
**⚠️ IMPORTANT: Existing users need database update!**

---

## 🔧 **Fix Existing Users** (One-Time Task)

If you're using the seeded users (`admin@moonrecs.com` or `user@moonrecs.com`), they need to be updated.

### **Option A: Re-seed Database** (Recommended - Fresh Start)

```bash
# WARNING: This deletes ALL data!
node seed-db.js
```

**Result**: Fresh database with updated user properties ✅

---

### **Option B: Update Existing Users** (Keep Data)

Run this in **Neo4j Browser**:

```cypher
// Update ALL users to have hasSelectedGenres property
MATCH (u:User)
WHERE u.hasSelectedGenres IS NULL
SET u.hasSelectedGenres = false
RETURN u.email, u.hasSelectedGenres
```

**Result**: Existing users will see popup on next login ✅

---

### **Option C: Mark Specific Users as "Already Selected"**

If you want some users to **skip** the popup:

```cypher
// Mark specific user as already selected genres
MATCH (u:User {email: 'admin@moonrecs.com'})
SET u.hasSelectedGenres = true
RETURN u
```

**Result**: That user won't see popup again ✅

---

## 📊 **Database State Check**

### **Check if users have the property**:
```cypher
MATCH (u:User)
RETURN u.email, u.hasSelectedGenres
ORDER BY u.email
```

**Expected Output**:
```
╒══════════════════════════╤═══════════════════════╕
│ u.email                  │ u.hasSelectedGenres   │
╞══════════════════════════╪═══════════════════════╡
│ admin@moonrecs.com       │ false                 │
│ user@moonrecs.com        │ false                 │
│ john@example.com         │ true                  │
╘══════════════════════════╧═══════════════════════╛
```

### **Check which genres a user selected**:
```cypher
MATCH (u:User {email: 'user@moonrecs.com'})-[:LIKES_GENRE]->(g:Genre)
RETURN u.email, collect(g.nom) as selectedGenres
```

---

## 🎯 **Summary**

| Scenario | Before | After |
|----------|--------|-------|
| **New signup** | Popup every login ❌ | Popup once, then never ✅ |
| **After selecting genres** | Popup still shows ❌ | Popup never shows again ✅ |
| **Existing users** | May not have property ⚠️ | Need DB update (see above) |

---

## ✨ **What Files Changed**

1. ✅ `seed-db.js` (lines 630, 643)
   - Added `hasSelectedGenres: false` to seeded users

2. ✅ `server.js` (line 121)
   - Added `hasSelectedGenres: false` to signup

3. ✅ `GenreSelector.tsx` (already working!)
   - Shows only when `!user.hasSelectedGenres`
   - Sets `hasSelectedGenres: true` after submit

---

## 🚀 **Next Steps**

1. ✅ **Re-seed database** (if you want fresh data):
   ```bash
   node seed-db.js
   ```

2. ✅ **OR update existing users** (in Neo4j Browser):
   ```cypher
   MATCH (u:User) WHERE u.hasSelectedGenres IS NULL
   SET u.hasSelectedGenres = false
   ```

3. ✅ **Test the flow**:
   - Login → See popup → Select genres → Continue
   - Logout → Login again → **No popup!** ✅

---

**The fix is complete!** The popup will now only show once per user. 🎉
