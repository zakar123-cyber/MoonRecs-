// One-time script to fix existing users
// This adds the hasSelectedGenres property to users who don't have it

const neo4j = require('neo4j-driver');
require('dotenv').config();

async function fixUsers() {
    const driver = neo4j.driver(
        process.env.NEO4J_URI,
        neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
    );

    const session = driver.session();

    try {
        console.log('🔧 Fixing existing users...');

        // Add hasSelectedGenres: false to users who don't have it
        const result = await session.run(
            `MATCH (u:User)
             WHERE u.hasSelectedGenres IS NULL
             SET u.hasSelectedGenres = false
             RETURN u.email, u.hasSelectedGenres`
        );

        console.log(`✅ Updated ${result.records.length} users:`);
        result.records.forEach(record => {
            console.log(`   - ${record.get('u.email')}: hasSelectedGenres = ${record.get('u.hasSelectedGenres')}`);
        });

        if (result.records.length === 0) {
            console.log('✅ No users needed updating. All good!');
        }

    } catch (e) {
        console.error('❌ Error fixing users:', e);
    } finally {
        await session.close();
        await driver.close();
    }
}

fixUsers();
