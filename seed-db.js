const neo4j = require('neo4j-driver');
require('dotenv').config();

// Configuration matches server.js
const NEO4J_URI = process.env.NEO4J_URI;
const NEO4J_USER = process.env.NEO4J_USER;
const NEO4J_PASSWORD = process.env.NEO4J_PASSWORD;

const driver = neo4j.driver(NEO4J_URI, neo4j.auth.basic(NEO4J_USER, NEO4J_PASSWORD));

const genres = [
    { id: 28, name: 'Action' },
    { id: 12, name: 'Adventure' },
    { id: 16, name: 'Animation' },
    { id: 35, name: 'Comedy' },
    { id: 80, name: 'Crime' },
    { id: 18, name: 'Drama' },
    { id: 878, name: 'Science Fiction' },
    { id: 27, name: 'Horror' },
    { id: 10749, name: 'Romance' },
    { id: 53, name: 'Thriller' },
    { id: 14, name: 'Fantasy' }
];

const movies = [
    {
        id: "1",
        title: "Inception",
        year: 2010,
        synopsis: "Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets is offered a chance to regain his old life as payment for a task considered to be impossible: \"inception\", the implantation of another person's idea into a target's subconscious.",
        poster: "https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/s3TBrRGB1jav7wJGNsODDb25sME.jpg",
        youtubeTrailer: "YoHD9XEInc0",
        avgRating: 8.8,
        genres: [28, 878, 12],
        cast: [
            { name: "Leonardo DiCaprio", profile_path: "/wo2hJpn04vbtmh0B9utCFdsQhxM.jpg" },
            { name: "Joseph Gordon-Levitt", profile_path: "/z2wONY8M8X5803Vb6sJ7wJ5P7cR.jpg" },
            { name: "Elliot Page", profile_path: "/eXj3eF3tLg2t7sK8b9a1a1a1a1a.jpg" } // Simplified
        ]
    },
    {
        id: "2",
        title: "Interstellar",
        year: 2014,
        synopsis: "The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.",
        poster: "https://image.tmdb.org/t/p/w500/gEU2QniL6E8ahDaNBk20YtQKvh.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg",
        youtubeTrailer: "zSWdZVtXT7E",
        avgRating: 8.6,
        genres: [12, 18, 878],
        cast: [
            { name: "Matthew McConaughey", profile_path: "/sY2mQD8CkWeoZwue0yCuylGKzGS.jpg" },
            { name: "Jessica Chastain", profile_path: "/xxLpA9b7H9QJv0J8Z8V9Z8V9Z8V.jpg" },
            { name: "Anne Hathaway", profile_path: "/tLelKoPNiyJCSEtQTz1ZFKJxXWb.jpg" }
        ]
    },
    {
        id: "3",
        title: "The Dark Knight",
        year: 2008,
        synopsis: "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets.",
        poster: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/hkBaDkMWbLaf8B1lsWsKX7Ew3Xq.jpg",
        youtubeTrailer: "EXeTwQWrcwY",
        avgRating: 9.0,
        genres: [18, 28, 80],
        cast: [
            { name: "Christian Bale", profile_path: "/b7fTC9WFkgqGOv77mLQzmD2UCQD.jpg" },
            { name: "Heath Ledger", profile_path: "/5Y9Hn3nlp2APQRzyOuHedjyoso.jpg" },
            { name: "Michael Caine", profile_path: "/klNx4Uqkr6CPklxJVXDkAdxv0TT.jpg" }
        ]
    },
    {
        id: "4",
        title: "Avengers: Endgame",
        year: 2019,
        synopsis: "After the devastating events of Infinity War, the universe is in ruins. With the help of remaining allies, the Avengers assemble once more in order to reverse Thanos' actions and restore balance to the universe.",
        poster: "https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg",
        youtubeTrailer: "TcMBFSGVi1c",
        avgRating: 8.4,
        genres: [12, 878, 28],
        cast: [
            { name: "Robert Downey Jr.", profile_path: "/5qHNjhtjMD4YWH3UP0rm4tKwxCL.jpg" },
            { name: "Chris Evans", profile_path: "/3bOGNsHlrswhyW79uvIHH1V43JI.jpg" },
            { name: "Mark Ruffalo", profile_path: "/z3dvKqMNDQWk3QLxzumbkQoXAx.jpg" }
        ]
    },
    {
        id: "5",
        title: "Pulp Fiction",
        year: 1994,
        synopsis: "A burger-loving hit man, his philosophical partner, a drug-addled gangster's moll and a washed-up boxer converge in this sprawling, comedic crime caper.",
        poster: "https://image.tmdb.org/t/p/w500/fIE3lAGcZDV1G6XM5KmuWnNsPp1.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/suaEOtk1916guXlRbfNSIuzVdb.jpg",
        youtubeTrailer: "s7EdQ4FqbhY",
        avgRating: 8.9,
        genres: [80, 18],
        cast: [
            { name: "John Travolta", profile_path: "/sHnm94PvP4fWfNl8vYyqbFqW8g.jpg" },
            { name: "Samuel L. Jackson", profile_path: "/mXN4Eh9NxiZJ7lG9Nn7n8q8q8q.jpg" },
            { name: "Uma Thurman", profile_path: "/f4p8q8q8q8q8q8q8q8q8q8q8.jpg" }
        ]
    },
    {
        id: "6",
        title: "The Matrix",
        year: 1999,
        synopsis: "Set in the 22nd century, The Matrix tells the story of a computer hacker who joins a group of underground insurgents fighting the vast and powerful computers who now rule the earth.",
        poster: "https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/fNG7i7RqMErkcqhohV2a6cV1Ehy.jpg",
        youtubeTrailer: "vKQi3bBA1y8",
        avgRating: 8.7,
        genres: [28, 878],
        cast: [
            { name: "Keanu Reeves", profile_path: "/rRdru6REr9ucJzaNnP7q5W5xQx.jpg" },
            { name: "Laurence Fishburne", profile_path: "/8w0a4a4a4a4a4a4a4a4a4a.jpg" },
            { name: "Carrie-Anne Moss", profile_path: "/8w0a4a4a4a4a4a4a4a4a4a.jpg" }
        ]
    },
    {
        id: "7",
        title: "Forrest Gump",
        year: 1994,
        synopsis: "A man with a low IQ has accomplished great things in his life and been present during significant historic events.",
        poster: "https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/wpu9Bx0hpxC0kn75ObBSQPV3LpU.jpg",
        youtubeTrailer: "bLvqoHBptjg",
        avgRating: 8.8,
        genres: [35, 18, 12],
        cast: [{ name: "Tom Hanks" }, { name: "Robin Wright" }, { name: "Gary Sinise" }]
    },
    {
        id: "8",
        title: "The Shawshank Redemption",
        year: 1994,
        synopsis: "Framed in the 1940s for the double murder of his wife and her lover, upstanding banker Andy Dufresne begins a new life at the Shawshank prison.",
        poster: "https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/kXfqcdQKqEBe0qwz8W4iAc8LxzT.jpg",
        youtubeTrailer: "6hB3S9bIaco",
        avgRating: 9.3,
        genres: [18, 80],
        cast: [{ name: "Tim Robbins" }, { name: "Morgan Freeman" }, { name: "Bob Gunton" }]
    },
    {
        id: "9",
        title: "Parasite",
        year: 2019,
        synopsis: "All unemployed, Ki-taek's family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident.",
        poster: "https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg",
        youtubeTrailer: "5xH0HfJHsaY",
        avgRating: 8.6,
        genres: [35, 18, 80],
        cast: [{ name: "Song Kang-ho" }, { name: "Lee Sun-kyun" }, { name: "Cho Yeo-jeong" }]
    },
    {
        id: "10",
        title: "Spider-Man: No Way Home",
        year: 2021,
        synopsis: "Peter Parker is unmasked and no longer able to separate his normal life from the high-stakes of being a super-hero.",
        poster: "https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/14QbnygCuTO0vl7CAFmPf1fgZfV.jpg",
        youtubeTrailer: "JfVOs4VSpmA",
        avgRating: 8.2,
        genres: [28, 12, 878],
        cast: [{ name: "Tom Holland" }, { name: "Zendaya" }, { name: "Benedict Cumberbatch" }]
    },
    {
        id: "11",
        title: "Fight Club",
        year: 1999,
        synopsis: "A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy.",
        poster: "https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/hZkgoQYus5vegHoetLkCJzb17zJ.jpg",
        youtubeTrailer: "BdJKm16Co6M",
        avgRating: 8.4,
        genres: [18],
        cast: [{ name: "Edward Norton" }, { name: "Brad Pitt" }, { name: "Helena Bonham Carter" }]
    },
    {
        id: "12",
        title: "The Godfather",
        year: 1972,
        synopsis: "Spanning the years 1945 to 1955, a chronicle of the fictional Italian-American Corleone crime family.",
        poster: "https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/tmU7GeKVybMWFButWEGl2M4GeiP.jpg",
        youtubeTrailer: "UaVTIH8mujA",
        avgRating: 8.7,
        genres: [18, 80],
        cast: [{ name: "Marlon Brando" }, { name: "Al Pacino" }, { name: "James Caan" }]
    },
    {
        id: "13",
        title: "The Lord of the Rings: The Fellowship of the Ring",
        year: 2001,
        synopsis: "Young hobbit Frodo Baggins, after inheriting a mysterious ring from his uncle Bilbo, must leave his home in order to keep it from falling into the hands of its evil creator.",
        poster: "https://image.tmdb.org/t/p/w500/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/vRQnzOn4HjIMX4LBq9nHhFXbsSu.jpg",
        youtubeTrailer: "V75dMMIW2B4",
        avgRating: 8.4,
        genres: [12, 14, 28],
        cast: [{ name: "Elijah Wood" }, { name: "Ian McKellen" }, { name: "Viggo Mortensen" }]
    },
    {
        id: "14",
        title: "Star Wars",
        year: 1977,
        synopsis: "Princess Leia is captured and held hostage by the evil Imperial forces in their effort to take over the galactic Empire.",
        poster: "https://image.tmdb.org/t/p/w500/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/4qC1CRyKgLUapXD5abpvivHAzwo.jpg",
        youtubeTrailer: "vZ734NWnAHA",
        avgRating: 8.2,
        genres: [12, 28, 878],
        cast: [{ name: "Mark Hamill" }, { name: "Harrison Ford" }, { name: "Carrie Fisher" }]
    },
    {
        id: "15",
        title: "Back to the Future",
        year: 1985,
        synopsis: "Eighties teenager Marty McFly is accidentally sent back in time to 1955.",
        poster: "https://image.tmdb.org/t/p/w500/fNOH9f1aA7XRTzl1sAOx9iF553Q.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg",
        youtubeTrailer: "qvsgGtivCgs",
        avgRating: 8.3,
        genres: [12, 35, 878],
        cast: [
            { name: "Michael J. Fox", profile_path: "/2JB4FMgQm1hJHmTopP9PmIVbe7v.jpg" },
            { name: "Christopher Lloyd", profile_path: "/nxVjkyb1URLbKvvCoU4hW7qX5s5.jpg" },
            { name: "Lea Thompson", profile_path: "/2JB4FMgQm1hJHmTopP9PmIVbe7v.jpg" }
        ]
    },
    {
        id: "16",
        title: "The Silence of the Lambs",
        year: 1991,
        synopsis: "Clarice Starling is a top student at the FBI's training academy.",
        poster: "https://image.tmdb.org/t/p/w500/rplLJ2hPcOQmkFhTqUte0MkEaO2.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/mfwq2nMBzArzQ7Y9RKE8SKeeTkg.jpg",
        youtubeTrailer: "W6Mm8Sbe__o",
        avgRating: 8.3,
        genres: [80, 18, 53],
        cast: [{ name: "Jodie Foster" }, { name: "Anthony Hopkins" }, { name: "Scott Glenn" }]
    },
    {
        id: "17",
        title: "Dune",
        year: 2021,
        synopsis: "Paul Atreides, a brilliant and gifted young man born into a great destiny beyond his understanding, must travel to the most dangerous planet in the universe.",
        poster: "https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/jYEW5xZkZk2WTrdbMGAPFuBqbDc.jpg",
        youtubeTrailer: "n9xhJrPXop4",
        avgRating: 7.9,
        genres: [878, 12],
        cast: [{ name: "Timothée Chalamet" }, { name: "Rebecca Ferguson" }, { name: "Oscar Isaac" }]
    },
    {
        id: "18",
        title: "Spirited Away",
        year: 2001,
        synopsis: "A young girl, Chihiro, becomes trapped in a strange new world of spirits.",
        poster: "https://image.tmdb.org/t/p/w500/3SUF0JmvlY9lQn0Yq7Q0d3fVq7W.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/bSXfU4dBzK4g5k5O6k4g5k5O6k4.jpg",
        youtubeTrailer: "ByXuk9QqQkk",
        avgRating: 8.5,
        genres: [16, 14, 10751],
        cast: [{ name: "Rumi Hiiragi" }, { name: "Miyu Irino" }, { name: "Mari Natsuki" }]
    },
    {
        id: "19",
        title: "Gladiator",
        year: 2000,
        synopsis: "In the year 180, the death of emperor Marcus Aurelius throws the Roman Empire into chaos.",
        poster: "https://image.tmdb.org/t/p/w500/ty8TGRuvJLPUmAR1H1nRIsgwvim.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/hZkgoQYus5vegHoetLkCJzb17zJ.jpg",
        youtubeTrailer: "owK1qxDselE",
        avgRating: 8.2,
        genres: [28, 18, 12],
        cast: [{ name: "Russell Crowe" }, { name: "Joaquin Phoenix" }, { name: "Connie Nielsen" }]
    },
    {
        id: "20",
        title: "Titanic",
        year: 1997,
        synopsis: "101-year-old Rose DeWitt Bukater tells the story of her life aboard the Titanic, 84 years later.",
        poster: "https://image.tmdb.org/t/p/w500/9xjZS2rlVxm8SFx8kPC3aIGCOYQ.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/yDI6D5ztbOMyOleoPxWXy8k5hF9.jpg",
        youtubeTrailer: "kVrqfYjkTdQ",
        avgRating: 7.9,
        genres: [18, 10749],
        cast: [{ name: "Leonardo DiCaprio" }, { name: "Kate Winslet" }, { name: "Billy Zane" }]
    },
    {
        id: "21",
        title: "Goodfellas",
        year: 1990,
        synopsis: "The true story of Henry Hill, a half-Irish, half-Sicilian Brooklyn kid who is adopted by neighbourhood gangsters.",
        poster: "https://image.tmdb.org/t/p/w500/aKuFiU82s5ISJpGZp7YkIr3kCUd.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/sw7mordbZxgITU877yTpZCuaPk5.jpg",
        youtubeTrailer: "qo5jJpHtI1Y",
        avgRating: 8.5,
        genres: [18, 80],
        cast: [{ name: "Robert De Niro" }, { name: "Ray Liotta" }, { name: "Joe Pesci" }]
    },
    {
        id: "22",
        title: "The Avengers",
        year: 2012,
        synopsis: "When an unexpected enemy emerges and threatens global safety and security, Nick Fury finds himself in need of a team.",
        poster: "https://image.tmdb.org/t/p/w500/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/nNmJRkg8wWnRmzQDe2FwKbPIsJV.jpg",
        youtubeTrailer: "eOrNdBpGMv8",
        avgRating: 7.7,
        genres: [878, 28, 12],
        cast: [{ name: "Robert Downey Jr." }, { name: "Chris Evans" }, { name: "Scarlett Johansson" }]
    },
    {
        id: "23",
        title: "Joker",
        year: 2019,
        synopsis: "During the 1980s, a failed stand-up comedian is driven insane and turns to a life of crime and chaos in Gotham City.",
        poster: "https://image.tmdb.org/t/p/w500/udDclJoHjfjb8EkGsdr7ZVjyUix.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/n6bUvigpRFqSwmPp1m2YDR94Vfs.jpg",
        youtubeTrailer: "zAGVQLHvwOY",
        avgRating: 8.2,
        genres: [80, 53, 18],
        cast: [
            { name: "Joaquin Phoenix", profile_path: "/nXMzvVF6xR3OXOedozfOcoFQ2Bu.jpg" },
            { name: "Robert De Niro", profile_path: "/cT8htcckIuyI1Lqwt1CvD92Gnr3.jpg" },
            { name: "Zazie Beetz", profile_path: "/sgxzT54GnvgeMnOZgpQQx9csB9M.jpg" }
        ]
    },
    {
        id: "24",
        title: "Django Unchained",
        year: 2012,
        synopsis: "With the help of a German bounty hunter, a freed slave sets out to rescue his wife from a brutal Mississippi plantation owner.",
        poster: "https://image.tmdb.org/t/p/w500/7oWY8VDWW7thTzWh3OKQTFZrmN5.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/2oZklIz5Dv0n93tFp9bUjjj5FjM.jpg",
        youtubeTrailer: "0fUCuvNlOCg",
        avgRating: 8.1,
        genres: [18, 37],
        cast: [{ name: "Jamie Foxx" }, { name: "Christoph Waltz" }, { name: "Leonardo DiCaprio" }]
    },
    {
        id: "25",
        title: "Coco",
        year: 2017,
        synopsis: "Despite his family’s baffling generations-old ban on music, Miguel dreams of becoming an accomplished musician like his idol, Ernesto de la Cruz.",
        poster: "https://image.tmdb.org/t/p/w500/gGEsBPAijhVUFoiNpgZXqRVWJt2.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/askg3SMvhqEl4OL52YuvdtX40Xy.jpg",
        youtubeTrailer: "Rvr68u6k5sI",
        avgRating: 8.2,
        genres: [16, 10751, 35, 12, 14],
        cast: [{ name: "Anthony Gonzalez" }, { name: "Gael García Bernal" }, { name: "Benjamin Bratt" }]
    },
    {
        id: "26",
        title: "Top Gun: Maverick",
        year: 2022,
        synopsis: "After more than thirty years of service as one of the Navy’s top aviators, Pete “Maverick” Mitchell finds himself training a detachment of TOP GUN graduates.",
        poster: "https://image.tmdb.org/t/p/w500/62HCnUTziyWcpDaBO2i1DXDAoLu.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/odJ4hx6g6vBt4lBWKFD1tI8WS4x.jpg",
        youtubeTrailer: "giXco2jaZ_4",
        avgRating: 8.3,
        genres: [28, 18],
        cast: [
            { name: "Tom Cruise", profile_path: "/8qBylBsQf4llkGrWR3qAsOtOU8O.jpg" },
            { name: "Miles Teller", profile_path: "/ci5oWvE3dFq8N355dM4W91k3gK.jpg" },
            { name: "Jennifer Connelly", profile_path: "/3o1p8K4K1F5H8r4g8K5G4f4g4.jpg" }
        ]
    },
    {
        id: "27",
        title: "Avatar",
        year: 2009,
        synopsis: "In the 22nd century, a paraplegic Marine is dispatched to the moon Pandora on a unique mission.",
        poster: "https://image.tmdb.org/t/p/w500/jRXYjXNq0Cs2TcJjLkki24MLp7u.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/vL5LR6WdxWPjCqv438WFpkihf0Q.jpg",
        youtubeTrailer: "5PSNL1qE6VY",
        avgRating: 7.5,
        genres: [28, 12, 14, 878],
        cast: [{ name: "Sam Worthington" }, { name: "Zoe Saldana" }, { name: "Sigourney Weaver" }]
    },
    {
        id: "28",
        title: "Schindler's List",
        year: 1993,
        synopsis: "The true story of how businessman Oskar Schindler saved over a thousand Jewish lives from the Nazis.",
        poster: "https://image.tmdb.org/t/p/w500/sF1U4EUQS8YHUYjNl3pMGNIQyr0.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/zb6fM1CX41D9rF9hdgclu0peUmy.jpg",
        youtubeTrailer: "gG22XNhtnoY",
        avgRating: 8.6,
        genres: [18, 36, 10752],
        cast: [{ name: "Liam Neeson" }, { name: "Ben Kingsley" }, { name: "Ralph Fiennes" }]
    },
    {
        id: "29",
        title: "Whiplash",
        year: 2014,
        synopsis: "Under the direction of a ruthless instructor, a talented young drummer begins to pursue perfection at any cost.",
        poster: "https://image.tmdb.org/t/p/w500/7FnDbYUlPxGcQA50X9U51hF0eR.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/6bbZ6Xygrf8U79tu520HV4h3N0I.jpg",
        youtubeTrailer: "7d_jQycdQGo",
        avgRating: 8.5,
        genres: [18, 10402],
        cast: [{ name: "Miles Teller" }, { name: "J.K. Simmons" }, { name: "Paul Reiser" }]
    },
    {
        id: "30",
        title: "The Prestige",
        year: 2006,
        synopsis: "A mysterious story of two magicians whose intense rivalry leads them on a life-long battle for supremacy.",
        poster: "https://image.tmdb.org/t/p/w500/tRNlZbgNCNOpLpbPEz5L8G8oa0J.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/54yOImQgj8i85u9hxxnaPxlG1y5.jpg",
        youtubeTrailer: "o4gHCmTQDVI",
        avgRating: 8.2,
        genres: [18, 9648, 53],
        cast: [{ name: "Hugh Jackman" }, { name: "Christian Bale" }, { name: "Michael Caine" }]
    },
    {
        id: "31",
        title: "Leon: The Professional",
        year: 1994,
        synopsis: "Léon, the top hit man in New York, has earned a rep as an effective \"cleaner\".",
        poster: "https://image.tmdb.org/t/p/w500/yI6X2cCM5YPJtxMhUd3dPGqDAhw.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/vVpEOvdxVbp2aV166j5Xlvb5Cdc.jpg",
        youtubeTrailer: "aNQqoExfQsg",
        avgRating: 8.3,
        genres: [80, 18, 53],
        cast: [{ name: "Jean Reno" }, { name: "Natalie Portman" }, { name: "Gary Oldman" }]
    },
    {
        id: "32",
        title: "Se7en",
        year: 1995,
        synopsis: "Two homicide detectives are on a desperate hunt for a serial killer whose crimes are based on the \"seven deadly sins\".",
        poster: "https://image.tmdb.org/t/p/w500/69Sns8WoET6CfaYlIkHZPXSbFMv.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/dYjZ27hPOZWQtj1glnEWxMPfL6L.jpg",
        youtubeTrailer: "znmZoVkCjpI",
        avgRating: 8.3,
        genres: [80, 9648, 53],
        cast: [{ name: "Brad Pitt" }, { name: "Morgan Freeman" }, { name: "Kevin Spacey" }]
    },
    {
        id: "33",
        title: "The Usual Suspects",
        year: 1995,
        synopsis: "Held in an L.A. interrogation room, Verbal Kint attempts to convince the feds that a mythic crime lord exist.",
        poster: "https://image.tmdb.org/t/p/w500/bUP53TEAVox3E6RSc81kM50gQ1r.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/910xSIl9v0bd8uJ77JgE3m3v1wO.jpg",
        youtubeTrailer: "oiXdPolca5w",
        avgRating: 8.2,
        genres: [18, 80, 53],
        cast: [{ name: "Stephen Baldwin" }, { name: "Gabriel Byrne" }, { name: "Chazz Palminteri" }]
    },
    {
        id: "34",
        title: "Saving Private Ryan",
        year: 1998,
        synopsis: "As U.S. troops storm the beaches of Normandy, three brothers lie dead on the battlefield.",
        poster: "https://image.tmdb.org/t/p/w500/u1wHUA0R48FH4WV3sGqjwx3aNZm.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/q7X7t0O7W0O7W0O7W0O7W0O7W0.jpg",
        youtubeTrailer: "zwhP5b4tD6g",
        avgRating: 8.2,
        genres: [18, 36, 10752],
        cast: [{ name: "Tom Hanks" }, { name: "Matt Damon" }, { name: "Tom Sizemore" }]
    },
    {
        id: "35",
        title: "WALL·E",
        year: 2008,
        synopsis: "WALL·E is the last robot left on an Earth that has been overrun with garbage.",
        poster: "https://image.tmdb.org/t/p/w500/hbw6gH8U8Q17eE6B0M9R0R4q530.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/fK5ssgvtI43z1968z7W7W7W7W7.jpg",
        youtubeTrailer: "CZ1CATNbXg0",
        avgRating: 8.0,
        genres: [16, 10751, 878],
        cast: [{ name: "Ben Burtt" }, { name: "Elissa Knight" }, { name: "Jeff Garlin" }]
    },
    {
        id: "36",
        title: "The Lion King",
        year: 1994,
        synopsis: "A young lion prince is cast out of his pride by his cruel uncle.",
        poster: "https://image.tmdb.org/t/p/w500/pM4w7A48OcdHlKweMef8HV2EfFD.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg",
        youtubeTrailer: "4sj1MT05lAA",
        avgRating: 8.5,
        genres: [16, 18, 10751],
        cast: [{ name: "Matthew Broderick" }, { name: "Jeremy Irons" }, { name: "James Earl Jones" }]
    },
    {
        id: "37",
        title: "Terminator 2: Judgment Day",
        year: 1991,
        synopsis: "Nearly 10 years have passed since Sarah Connor was targeted for termination.",
        poster: "https://image.tmdb.org/t/p/w500/v4QfYZMACODlWul9doN9VqHMKIY.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/xT98tLqatZPQApyRmlPL12LtiWp.jpg",
        youtubeTrailer: "lwSysg9o7wE",
        avgRating: 8.6,
        genres: [28, 53, 878],
        cast: [{ name: "Arnold Schwarzenegger" }, { name: "Linda Hamilton" }, { name: "Edward Furlong" }]
    },
    {
        id: "38",
        title: "Back to the Future Part II",
        year: 1989,
        synopsis: "Marty and Doc are at it again in this wacky sequel to the 1985 blockbuster.",
        poster: "https://image.tmdb.org/t/p/w500/h28t2JNNGrZx0fIuAw8a6FfIvZe.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/x4N74cycmaoXIHSUZnAb43Zxv8.jpg",
        youtubeTrailer: "MdENmefJRpw",
        avgRating: 7.7,
        genres: [12, 35, 878],
        cast: [{ name: "Michael J. Fox" }, { name: "Christopher Lloyd" }, { name: "Lea Thompson" }]
    },
    {
        id: "39",
        title: "Alien",
        year: 1979,
        synopsis: "During its return to the earth, commercial spaceship Nostromo intercepts a distress signal.",
        poster: "https://image.tmdb.org/t/p/w500/vfrQk5IPloGg1v9Rzbh2Eg3VGyM.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/AmR3JG1VQVxU8TfAvljUhfSFUOx.jpg",
        youtubeTrailer: "LjLamj-b0I8",
        avgRating: 8.1,
        genres: [27, 878],
        cast: [{ name: "Sigourney Weaver" }, { name: "Tom Skerritt" }, { name: "Veronica Cartwright" }]
    },
    {
        id: "40",
        title: "The Shining",
        year: 1980,
        synopsis: "Jack Torrance accepts a caretaker job at the Overlook Hotel.",
        poster: "https://image.tmdb.org/t/p/w500/bdTEr83vKdbAdWfT8w91cMvM9m8.jpg",
        backdrop: "https://image.tmdb.org/t/p/w1280/n6bUvigpRFqSwmPp1m2YDR94Vfs.jpg",
        youtubeTrailer: "5Cb3ik6zP2I",
        avgRating: 8.2,
        genres: [27, 53],
        cast: [
            { name: "Jack Nicholson", profile_path: "/h8i5nJwUe2jCR3U5s9s9.jpg" }, // Facetious, but I'll use a placeholder if can't finding
            { name: "Shelley Duvall", profile_path: "/eXj3eF3tLg2t7sK8b9a1a1a1a1a.jpg" },
            { name: "Danny Lloyd", profile_path: "/eXj3eF3tLg2t7sK8b9a1a1a1a1a.jpg" }
        ]
    }
];

async function seed() {
    const session = driver.session();
    try {
        console.log("Cleaning database...");
        await session.run('MATCH (n) DETACH DELETE n');

        console.log("Creating Genres...");
        for (const genre of genres) {
            await session.run(
                'CREATE (g:Genre {id: $id, nom: $name})',
                { id: genre.id, name: genre.name }
            );
        }

        console.log("Creating Films and Actors...");
        for (const movie of movies) {
            // Create Film
            await session.run(
                `CREATE (f:Film {
                    id: $id, 
                    titre: $title, 
                    annee: $year, 
                    synopsis: $synopsis,
                    poster: $poster,
                    backdrop: $backdrop,
                    youtubeTrailer: $youtubeTrailer,
                    avgRating: $avgRating
                })`,
                {
                    id: movie.id,
                    title: movie.title,
                    year: neo4j.int(movie.year),
                    synopsis: movie.synopsis,
                    poster: movie.poster,
                    backdrop: movie.backdrop,
                    youtubeTrailer: movie.youtubeTrailer,
                    avgRating: movie.avgRating
                }
            );

            // Connect Genres
            for (const genreId of movie.genres) {
                await session.run(
                    `MATCH (f:Film {id: $movieId}), (g:Genre {id: $genreId})
                     MERGE (f)-[:APPARTIENT_A]->(g)`,
                    { movieId: movie.id, genreId: genreId }
                );
            }

            // Connect Cast (Actors)
            if (movie.cast) {
                for (const actor of movie.cast) {
                    await session.run(
                        `MERGE (a:Acteur {nom: $name})
                         ON CREATE SET a.profile_path = $profile_path
                         ON MATCH SET a.profile_path = $profile_path
                         WITH a
                         MATCH (f:Film {id: $movieId})
                         MERGE (f)-[:A_JOUE]->(a)`,
                        {
                            name: actor.name,
                            profile_path: actor.profile_path || '',
                            movieId: movie.id
                        }
                    );
                }
            }
        }

        // Create a default user and admin
        console.log("Creating Users...");
        const bcrypt = require('bcryptjs');
        const hash = await bcrypt.hash('123456', 10);

        // Admin
        await session.run(
            `CREATE (u:User {
                id: 'admin_001', 
                email: 'admin@moonrecs.com', 
                password: $password, 
                firstName: 'Admin', 
                lastName: 'User',
                role: 'admin',
                hasSelectedGenres: false
            })`,
            { password: hash }
        );

        // Regular User
        await session.run(
            `CREATE (u:User {
                id: 'user_001', 
                email: 'user@moonrecs.com', 
                password: $password, 
                firstName: 'John', 
                lastName: 'Doe',
                role: 'user',
                hasSelectedGenres: false
            })`,
            { password: hash }
        );

        console.log("Seeding complete!");

    } catch (e) {
        console.error("Seeding Error:", e);
    } finally {
        await session.close();
        await driver.close();
    }
}

seed();
