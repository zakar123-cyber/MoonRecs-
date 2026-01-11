
import { useState, useEffect } from 'react';
import axios from '../../shared/axios';
import { useAppSelector } from '../../store/hooks';
import { toast } from 'react-toastify';
import { Item, DetailMovie, Video } from '../../shared/types';
import Title from '../../components/Common/Title';
import { FaPlus, FaSearch, FaTimes, FaCloudDownloadAlt } from 'react-icons/fa';
import Sidebar from "../../components/Common/Sidebar";
import { useCurrentViewportView } from "../../hooks/useCurrentViewportView";
import { GiHamburgerMenu } from "react-icons/gi";
import { Link } from "react-router-dom";
import { LazyLoadImage } from "react-lazy-load-image-component";

const AdminDashboard = () => {
    const { user } = useAppSelector(state => state.auth);
    const { isMobile } = useCurrentViewportView();
    const [isSidebarActive, setIsSidebarActive] = useState(false);

    const [activeTab, setActiveTab] = useState<'film' | 'acteur' | 'genre' | 'user'>('film');

    // Data States
    const [movies, setMovies] = useState<Item[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [genres, setGenres] = useState<any[]>([]);
    const [actors, setActors] = useState<any[]>([]);

    const [loading, setLoading] = useState(true);

    // Modal States
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    // Edit State
    const [editingId, setEditingId] = useState<string | number | null>(null);

    // Movie Form Data
    const [formData, setFormData] = useState({
        title: '',
        year: new Date().getFullYear(),
        synopsis: '',
        poster_path: '',
        backdrop_path: '',
        video_key: '',
        genres: [] as number[],
        cast: [] as { name: string; character: string; profile_path: string }[]
    });

    // Helper Form Data (Genre/Actor/User)
    const [genreForm, setGenreForm] = useState({ name: '' });
    const [actorForm, setActorForm] = useState({ name: '', profile_path: '' });
    const [userForm, setUserForm] = useState({ firstName: '', lastName: '', role: 'user' }); // Only for editing

    // API Search Data
    const [tmdbKey, setTmdbKey] = useState(localStorage.getItem('tmdb_key') || '');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Item[]>([]);
    const [searching, setSearching] = useState(false);

    useEffect(() => {
        if (user?.role === 'admin') {
            fetchData();
        }
    }, [user, activeTab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'film') {
                const res = await axios.get('/admin/movies');
                setMovies(res.data.results);
            } else if (activeTab === 'user') {
                const res = await axios.get('/users');
                setUsers(res.data);
            } else if (activeTab === 'genre') {
                const res = await axios.get('/genres/all');
                setGenres(res.data);
            } else if (activeTab === 'acteur') {
                const res = await axios.get('/actors');
                setActors(res.data);
            }
        } catch (e) {
            console.error(e);
            toast.error("Failed to load data");
        } finally { setLoading(false); }
    };

    const deleteItem = async (id: number | string, type: string) => {
        if (!window.confirm(`Delete this ${type}?`)) return;
        try {
            if (type === 'movie') {
                await axios.delete(`/movie/${id}`);
                setMovies(movies.filter(m => m.id !== id));
            } else if (type === 'user') {
                await axios.delete(`/user/${id}`);
                setUsers(users.filter(u => u.id !== id));
            } else if (type === 'genre') {
                await axios.delete(`/genre/${id}`);
                setGenres(genres.filter(g => g.id !== id));
            } else if (type === 'actor') {
                await axios.delete(`/actor/${id}`);
                setActors(actors.filter(a => a.elementId !== id)); // Assuming elementId
            }
            toast.success("Deleted successfully");
        } catch (e) {
            toast.error("Failed to delete");
        }
    };

    const handleSaveMovie = async () => {
        if (!formData.title) return toast.error("Title is required");
        try {
            if (editingId) {
                await axios.put(`/movie/${editingId}`, formData);
                toast.success("Movie updated!");
            } else {
                await axios.post('/movie', formData);
                toast.success("Movie saved!");
            }
            setIsFormOpen(false);
            setEditingId(null);
            fetchData();
            // Reset form
            setFormData({
                title: '',
                year: new Date().getFullYear(),
                synopsis: '',
                poster_path: '',
                backdrop_path: '',
                video_key: '',
                genres: [],
                cast: []
            });
        } catch (e) {
            console.error(e);
            toast.error("Failed to save movie");
        }
    };

    const openEditMovie = async (movie: Item) => {
        // Need to fetch full details including cast if not present in list
        // For now assume list has limited info, ideally we fetch details.
        // But our /admin/movies endpoint (from previous turn) might be returning basics.
        // Let's rely on stored data or better fetch it.
        try {
            const res = await axios.get(`/movie/${movie.id}`);
            const m = res.data;
            // Also need cast! /movie/:id/credits
            const credRes = await axios.get(`/movie/${movie.id}/credits`);
            const cast = credRes.data.cast || [];

            setFormData({
                title: m.title || m.name || '',
                year: (m.release_date ? parseInt(m.release_date.split('-')[0]) : new Date().getFullYear()),
                synopsis: m.overview || '',
                poster_path: m.poster_path || '',
                backdrop_path: m.backdrop_path || '',
                video_key: m.youtubeTrailer || '', // Assuming this comes from details
                genres: m.genres ? m.genres.map((g: any) => g.id) : [],
                cast: cast
            });
            setEditingId(m.id);
            setIsFormOpen(true);
        } catch (e) {
            toast.error("Could not load movie details");
        }
    };

    // Generic Save handlers for other tabs could go here or inline
    const handleSaveGenre = async () => {
        if (!genreForm.name) return;
        try {
            if (editingId) {
                await axios.put(`/genre/${editingId}`, genreForm);
                toast.success("Genre updated");
            } else {
                await axios.post('/genre', genreForm);
                toast.success("Genre created");
            }
            setEditingId(null);
            setGenreForm({ name: '' });
            fetchData();
        } catch (e) { toast.error("Failed"); }
    };

    const handleSaveActor = async () => {
        if (!actorForm.name) return;
        try {
            if (editingId) {
                await axios.put(`/actor/${editingId}`, actorForm);
                toast.success("Actor updated");
            } else {
                await axios.post('/actor', actorForm);
                toast.success("Actor created");
            }
            setEditingId(null);
            setActorForm({ name: '', profile_path: '' });
            fetchData();
        } catch (e) { toast.error("Failed"); }
    };

    // ... search functions remain mostly same ...

    // Search States
    const [filmSearch, setFilmSearch] = useState('');
    const [actorSearch, setActorSearch] = useState('');

    const handleSearchTMDB = async () => {
        if (!tmdbKey) return toast.error("Please enter a TMDB API Key");
        if (!searchQuery) return toast.error("Enter a search query");

        localStorage.setItem('tmdb_key', tmdbKey);
        setSearching(true);
        try {
            const endpoint = activeTab === 'acteur' ? 'person' : 'movie';
            const resp = await fetch(`https://api.themoviedb.org/3/search/${endpoint}?api_key=${tmdbKey}&query=${encodeURIComponent(searchQuery)}`);
            const data = await resp.json();
            if (data.results) {
                setSearchResults(data.results);
            } else {
                toast.error(data.status_message || "Error searching TMDB");
            }
        } catch (e) {
            toast.error("Failed to search TMDB");
        } finally {
            setSearching(false);
        }
    };

    const selectTMDBActor = async (person: any) => {
        setActorForm({
            name: person.name,
            profile_path: person.profile_path ? `https://image.tmdb.org/t/p/w185${person.profile_path}` : ''
        });
        setEditingId(null); // New actor
        setIsSearchOpen(false);
        // Could auto-save or let user click 'Add'
        // For better UX, let's just populate the form
        toast.info("Actor details loaded. Click Add to save.");
    };

    const selectTMDBMovie = async (movie: Item) => {
        // ... (existing movie selection logic)
        try {
            const detailResp = await fetch(`https://api.themoviedb.org/3/movie/${movie.id}?api_key=${tmdbKey}&append_to_response=videos`);
            const detailData = await detailResp.json();
            const trailer = detailData.videos?.results?.find((v: Video) => v.type === "Trailer" && v.site === "YouTube")?.key || "";
            const creditsResp = await fetch(`https://api.themoviedb.org/3/movie/${movie.id}/credits?api_key=${tmdbKey}`);
            const creditsData = await creditsResp.json();
            const cast = creditsData.cast?.slice(0, 10).map((c: any) => ({
                name: c.name,
                character: c.character,
                profile_path: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : ''
            })) || [];

            setFormData({
                title: movie.title || movie.name || '',
                year: (movie.release_date ? parseInt(movie.release_date.split('-')[0]) : new Date().getFullYear()),
                synopsis: movie.overview || '',
                poster_path: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : '',
                backdrop_path: movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : '',
                video_key: trailer,
                genres: movie.genre_ids || [],
                cast: cast
            });
            setIsSearchOpen(false);
            setIsFormOpen(true);
            toast.info("Form populated from TMDB.");
        } catch (e) {
            console.error(e);
            toast.error("Error fetching details");
        }
    };

    if (user?.role !== 'admin') return <div className="text-white p-10 text-center"><h1>Access Denied</h1></div>;

    // Filter items locally
    const filteredMovies = movies.filter(m => (m.title || (m as any).original_title || '').toLowerCase().includes(filmSearch.toLowerCase()));
    const filteredActors = actors.filter(a => (a.nom || '').toLowerCase().includes(actorSearch.toLowerCase()));

    return (
        <div className="flex min-h-screen">
            <Sidebar
                onCloseSidebar={() => setIsSidebarActive(false)}
                isSidebarActive={isSidebarActive}
            />

            <div className="flex-grow flex flex-col gap-5 px-[4vw] md:px-[2vw] py-10 md:pt-10 pt-5 text-white relative transition-all duration-300">

                {/* Mobile Header */}
                <div className="flex md:hidden justify-between items-center mb-5">
                    <Link to="/" className="flex gap-2 items-center">
                        <LazyLoadImage
                            src="/logo.png"
                            className="h-10 w-10 rounded-full object-cover"
                            alt="Logo"
                        />
                        <p className="text-xl text-white font-medium tracking-wider uppercase">
                            Moon<span className="text-primary">Recs</span>
                        </p>
                    </Link>
                    <button onClick={() => setIsSidebarActive((prev) => !prev)}>
                        <GiHamburgerMenu size={25} />
                    </button>
                </div>

                <Title value="Admin Dashboard" />
                <h1 className="text-3xl font-bold mb-5">Admin Dashboard</h1>

                {/* TABS */}
                <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
                    {['acteur', 'film', 'genre', 'user'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => { setActiveTab(tab as any); setEditingId(null); setIsFormOpen(false); }}
                            className={`px-6 py-2 rounded-full font-medium transition capitalize ${activeTab === tab
                                ? 'bg-primary text-white border-2 border-primary'
                                : 'bg-[#222] text-gray-400 border-2 border-transparent hover:bg-[#333]'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Main Content */}
                <div className="bg-[#1a1a1a] p-6 rounded-xl border border-gray-700">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-semibold capitalize">Manage {activeTab}s</h2>
                        <div className="flex gap-3">
                            {activeTab === 'film' && (
                                <>
                                    <div className="relative">
                                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                                        <input
                                            type="text"
                                            placeholder="Search movies..."
                                            className="bg-gray-700 text-white pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                                            value={filmSearch}
                                            onChange={(e) => setFilmSearch(e.target.value)}
                                        />
                                    </div>
                                    <button
                                        onClick={() => { setEditingId(null); setFormData(prev => ({ ...prev, title: '' })); setIsFormOpen(true); }}
                                        className="flex items-center gap-2 bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600 transition border border-gray-500"
                                    >
                                        <FaPlus /> Manual Entry
                                    </button>
                                    <button
                                        onClick={() => setIsSearchOpen(true)}
                                        className="flex items-center gap-2 bg-primary px-4 py-2 rounded-lg hover:bg-blue-600 transition"
                                    >
                                        <FaCloudDownloadAlt /> Import via API
                                    </button>
                                </>
                            )}
                            {activeTab === 'acteur' && (
                                <button
                                    onClick={() => setIsSearchOpen(true)}
                                    className="flex items-center gap-2 bg-primary px-4 py-2 rounded-lg hover:bg-blue-600 transition"
                                >
                                    <FaCloudDownloadAlt /> Import via API
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        {/* MOVIES TABLE */}
                        {activeTab === 'film' && (
                            <table className="w-full text-left text-gray-300">
                                <thead>
                                    <tr className="border-b border-gray-700 text-gray-400 uppercase text-xs tracking-wider">
                                        <th className="p-4">Title</th>
                                        <th className="p-4">ID</th>
                                        <th className="p-4">Year</th>
                                        <th className="p-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {filteredMovies.map(m => (
                                        <tr key={m.id} className="hover:bg-white/5 transition">
                                            <td className="p-4 font-medium text-white flex items-center gap-3">
                                                {m.poster_path && <img src={m.poster_path.startsWith('http') ? m.poster_path : `https://image.tmdb.org/t/p/w200${m.poster_path}`} className="w-8 h-12 object-cover rounded" alt="" />}
                                                {m.title || m.original_title}
                                            </td>
                                            <td className="p-4 font-mono text-sm text-gray-500">{m.id}</td>
                                            <td className="p-4">{m.release_date?.split('-')[0] || (m as any).annee || m.first_air_date?.split('-')[0]}</td>
                                            <td className="p-4 text-right">
                                                <button onClick={() => openEditMovie(m)} className="mr-2 px-3 py-1 bg-blue-500/10 text-blue-500 rounded hover:bg-blue-500 hover:text-white transition text-sm">Edit</button>
                                                <button onClick={() => deleteItem(m.id, 'movie')} className="px-3 py-1 bg-red-500/10 text-red-500 rounded hover:bg-red-500 hover:text-white transition text-sm">Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        {/* ... (Rest used to be here, assume updated if needed but using replace chunk) ... */
                            /* Wait, replace_file_content isn't great for skipping chunks. I need to be careful not to delete ACTOR/GENRE/USER tables if I select a large range.
                            The StartLine 326 matches the start of "Main Content".
                            I need to preserve Actors/Users tables.
                            Let's target just the header and Movie table part to be safe, or write everything out. 
                            Given the complexity, I will replace the HEADER part first, then the MOVIE table part.
                            Actually, I'll do a focused replace on the HEADER area to add buttons/search, and then another replace on the MOVIE table to use filteredMovies.
                            But wait, the user wants "each time i add film it update actors".
                            Let's just update the whole Main Content block since I have it. I need to output the Actor/Genre/User tables too if I replace the whole block.
                            */
                        }

                        {/* ACTORS TABLE */}
                        {activeTab === 'acteur' && (
                            <>
                                <div className="mb-4 flex flex-col md:flex-row gap-4 items-center justify-between">
                                    <div className="relative w-full md:w-1/3">
                                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                                        <input
                                            type="text"
                                            placeholder="Search existing actors..."
                                            className="w-full bg-gray-700 text-white pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                                            value={actorSearch}
                                            onChange={(e) => setActorSearch(e.target.value)}
                                        />
                                    </div>
                                    <div className="flex gap-2 w-full md:w-auto">
                                        <input placeholder="New Name" className="bg-[#2a2a2a] border border-gray-600 rounded p-2 text-sm flex-grow md:w-40 focus:border-primary focus:outline-none" value={actorForm.name} onChange={e => setActorForm({ ...actorForm, name: e.target.value })} />
                                        <input placeholder="Image URL" className="bg-[#2a2a2a] border border-gray-600 rounded p-2 text-sm flex-grow md:w-40 focus:border-primary focus:outline-none" value={actorForm.profile_path} onChange={e => setActorForm({ ...actorForm, profile_path: e.target.value })} />
                                        <button onClick={handleSaveActor} className="bg-primary px-4 py-2 rounded text-sm hover:bg-blue-600 font-medium whitespace-nowrap">{editingId ? 'Update' : 'Add'}</button>
                                        {editingId && <button onClick={() => { setEditingId(null); setActorForm({ name: '', profile_path: '' }); }} className="text-gray-400 ml-2 hover:text-white">Cancel</button>}
                                    </div>
                                </div>
                                <div className="overflow-y-auto max-h-[600px] border-t border-gray-800">
                                    <table className="w-full text-left text-gray-300">
                                        <thead>
                                            <tr className="border-b border-gray-700 text-gray-400 uppercase text-xs tracking-wider sticky top-0 bg-[#1a1a1a]">
                                                <th className="p-4">Image</th>
                                                <th className="p-4">Name</th>
                                                <th className="p-4 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-800">
                                            {filteredActors.map(a => (
                                                <tr key={a.elementId} className="hover:bg-white/5 transition">
                                                    <td className="p-4">
                                                        <img src={a.profile_path || "https://via.placeholder.com/40"} className="w-10 h-10 object-cover rounded-full bg-gray-800" alt="" />
                                                    </td>
                                                    <td className="p-4 font-medium">{a.nom}</td>
                                                    <td className="p-4 text-right">
                                                        <button onClick={() => { setEditingId(a.elementId); setActorForm({ name: a.nom, profile_path: a.profile_path }); }} className="mr-2 px-3 py-1 text-blue-500 hover:text-blue-400 transition bg-blue-500/10 rounded">Edit</button>
                                                        <button onClick={() => deleteItem(a.elementId, 'actor')} className="px-3 py-1 text-red-500 hover:text-red-400 transition bg-red-500/10 rounded">Delete</button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}

                        {/* GENRES TABLE */}
                        {activeTab === 'genre' && (
                            <div>
                                <div className="mb-4 flex gap-2">
                                    <input placeholder="Genre Name" className="bg-[#222] border border-gray-600 rounded p-2 text-sm" value={genreForm.name} onChange={e => setGenreForm({ ...genreForm, name: e.target.value })} />
                                    <button onClick={handleSaveGenre} className="bg-primary px-4 py-2 rounded text-sm hover:bg-blue-600">{editingId ? 'Update' : 'Add'}</button>
                                    {editingId && <button onClick={() => { setEditingId(null); setGenreForm({ name: '' }); }} className="text-gray-400 ml-2">Cancel</button>}
                                </div>
                                <table className="w-full text-left text-gray-300">
                                    <thead>
                                        <tr className="border-b border-gray-700 text-gray-400 uppercase text-xs tracking-wider">
                                            <th className="p-4">ID</th>
                                            <th className="p-4">Name</th>
                                            <th className="p-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-800">
                                        {genres.map(g => (
                                            <tr key={g.id} className="hover:bg-white/5 transition">
                                                <td className="p-4 font-mono text-sm text-gray-500">{g.id}</td>
                                                <td className="p-4">{g.name}</td>
                                                <td className="p-4 text-right">
                                                    <button onClick={() => { setEditingId(g.id); setGenreForm({ name: g.name }); }} className="mr-2 px-3 py-1 text-blue-500 hover:underline">Edit</button>
                                                    <button onClick={() => deleteItem(g.id, 'genre')} className="px-3 py-1 text-red-500 hover:underline">Delete</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* USERS TABLE */}
                        {activeTab === 'user' && (
                            <table className="w-full text-left text-gray-300">
                                <thead>
                                    <tr className="border-b border-gray-700 text-gray-400 uppercase text-xs tracking-wider">
                                        <th className="p-4">User</th>
                                        <th className="p-4">Email</th>
                                        <th className="p-4">Role</th>
                                        <th className="p-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {users.map(u => (
                                        <tr key={u.id} className="hover:bg-white/5 transition">
                                            <td className="p-4 flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-xs font-bold">{u.firstName?.[0]}</div>
                                                {u.firstName} {u.lastName}
                                            </td>
                                            <td className="p-4 text-gray-400">{u.email}</td>
                                            <td className="p-4"><span className={`px-2 py-1 rounded text-xs ${u.role === 'admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-700 text-gray-300'}`}>{u.role}</span></td>
                                            <td className="p-4 text-right">
                                                <button onClick={() => deleteItem(u.id, 'user')} className="px-3 py-1 text-red-500 hover:underline">Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        {!loading && ((activeTab === 'film' && filteredMovies.length === 0) || (activeTab === 'genre' && genres.length === 0)) && <p className="p-5 text-center text-gray-400">No items found.</p>}
                        {loading && <p className="p-5 text-center">Loading...</p>}
                    </div>
                </div>

                {/* FORM MODAL */}
                {isFormOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto">
                        <div className="bg-[#1f1f1f] w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-700 max-h-[90vh] overflow-y-auto">
                            <div className="flex justify-between items-center p-6 border-b border-gray-700 sticky top-0 bg-[#1f1f1f] z-10">
                                <h2 className="text-2xl font-bold">Add/Edit Movie</h2>
                                <button onClick={() => setIsFormOpen(false)} className="text-gray-400 hover:text-white"><FaTimes size={24} /></button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm text-gray-400 mb-1">Title</label>
                                        <input
                                            type="text"
                                            className="w-full bg-[#2a2a2a] border border-gray-700 rounded p-2 focus:border-primary focus:outline-none"
                                            value={formData.title}
                                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-400 mb-1">Year</label>
                                        <input
                                            type="number"
                                            className="w-full bg-[#2a2a2a] border border-gray-700 rounded p-2 focus:border-primary focus:outline-none"
                                            value={formData.year}
                                            onChange={e => setFormData({ ...formData, year: parseInt(e.target.value) })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Synopsis</label>
                                    <textarea
                                        className="w-full bg-[#2a2a2a] border border-gray-700 rounded p-2 h-24 focus:border-primary focus:outline-none"
                                        value={formData.synopsis}
                                        onChange={e => setFormData({ ...formData, synopsis: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Poster URL (Full HTTPS Link)</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            className="w-full bg-[#2a2a2a] border border-gray-700 rounded p-2 focus:border-primary focus:outline-none"
                                            value={formData.poster_path}
                                            onChange={e => setFormData({ ...formData, poster_path: e.target.value })}
                                            placeholder="https://image.tmdb.org/..."
                                        />
                                        {formData.poster_path && <img src={formData.poster_path} alt="Preview" className="h-10 w-auto rounded border border-gray-600" />}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Backdrop URL</label>
                                    <input
                                        type="text"
                                        className="w-full bg-[#2a2a2a] border border-gray-700 rounded p-2 focus:border-primary focus:outline-none"
                                        value={formData.backdrop_path}
                                        onChange={e => setFormData({ ...formData, backdrop_path: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">YouTube Trailer Key (e.g. d9MywbfFWHk)</label>
                                    <input
                                        type="text"
                                        className="w-full bg-[#2a2a2a] border border-gray-700 rounded p-2 focus:border-primary focus:outline-none"
                                        value={formData.video_key}
                                        onChange={e => setFormData({ ...formData, video_key: e.target.value })}
                                    />
                                </div>

                                {/* Cast Section */}
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-300 mb-3">Cast</h3>
                                    <div className="space-y-3 mb-3 max-h-40 overflow-y-auto px-1 custom-scrollbar">
                                        {formData.cast && formData.cast.map((c, i) => (
                                            <div key={i} className="flex items-center gap-3 bg-[#222] p-2 rounded border border-gray-700">
                                                <img src={c.profile_path || "https://via.placeholder.com/40"} className="w-10 h-10 rounded-full object-cover text-xs" alt="Img" />
                                                <div className="flex-grow flex gap-2">
                                                    <input
                                                        value={c.name}
                                                        onChange={(e) => {
                                                            const newCast = [...formData.cast];
                                                            newCast[i].name = e.target.value;
                                                            setFormData({ ...formData, cast: newCast });
                                                        }}
                                                        className="bg-transparent text-sm font-medium w-1/2 focus:outline-none placeholder-gray-600"
                                                        placeholder="Actor Name"
                                                    />
                                                    <div className="w-px bg-gray-700"></div>
                                                    <input
                                                        value={c.character}
                                                        onChange={(e) => {
                                                            const newCast = [...formData.cast];
                                                            newCast[i].character = e.target.value;
                                                            setFormData({ ...formData, cast: newCast });
                                                        }}
                                                        className="bg-transparent text-xs text-gray-400 w-1/2 focus:outline-none placeholder-gray-600"
                                                        placeholder="Role"
                                                    />
                                                </div>
                                                <button onClick={() => {
                                                    const newCast = formData.cast.filter((_, idx) => idx !== i);
                                                    setFormData({ ...formData, cast: newCast });
                                                }} className="text-red-500 hover:text-white px-2">×</button>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setFormData({
                                                ...formData,
                                                cast: [...formData.cast, { name: '', character: '', profile_path: '' }]
                                            })}
                                            className="text-primary text-sm hover:underline"
                                        >
                                            + Add Cast Member
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="p-6 border-t border-gray-700 flex justify-end gap-3 sticky bottom-0 bg-[#1f1f1f]">
                                <button onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded text-gray-300 hover:text-white">Cancel</button>
                                <button onClick={handleSaveMovie} className="px-6 py-2 bg-primary rounded hover:bg-blue-600 font-medium">Save Movie</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* API SEARCH MODAL */}
                {isSearchOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
                        <div className="bg-[#1f1f1f] w-full max-w-xl rounded-2xl shadow-2xl border border-gray-700 max-h-[80vh] flex flex-col">
                            <div className="p-6 border-b border-gray-700 flex justify-between items-center">
                                <h2 className="text-xl font-bold flex items-center gap-2"><FaCloudDownloadAlt /> Import {activeTab === 'acteur' ? 'Person' : 'Movie'}</h2>
                                <button onClick={() => setIsSearchOpen(false)} className="text-gray-400 hover:text-white"><FaTimes size={20} /></button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">TMDB API Key (v3)</label>
                                    <input
                                        type="text"
                                        className="w-full bg-[#2a2a2a] border border-gray-700 rounded p-2 text-sm focus:border-primary focus:outline-none"
                                        value={tmdbKey}
                                        onChange={e => setTmdbKey(e.target.value)}
                                        placeholder="Enter your TMDB API Key..."
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Saved locally for convenience.</p>
                                </div>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        className="flex-grow bg-[#2a2a2a] border border-gray-700 rounded p-2 focus:border-primary focus:outline-none"
                                        value={searchQuery}
                                        onChange={e => setSearchQuery(e.target.value)}
                                        placeholder={activeTab === 'acteur' ? "Search Person (e.g. Leonardo)" : "Search Movie (e.g. Matrix)"}
                                        onKeyDown={e => e.key === 'Enter' && handleSearchTMDB()}
                                    />
                                    <button onClick={handleSearchTMDB} disabled={searching} className="bg-primary px-4 rounded hover:bg-blue-600 disabled:opacity-50">
                                        <FaSearch />
                                    </button>
                                </div>

                                <div className="h-64 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                                    {searching && <p className="text-center text-gray-500 py-4">Searching...</p>}
                                    {!searching && searchResults.length === 0 && <p className="text-center text-gray-600 py-4">No results.</p>}
                                    {searchResults.map(res => (
                                        <div key={res.id} onClick={() => activeTab === 'acteur' ? selectTMDBActor(res) : selectTMDBMovie(res)} className="flex items-center gap-3 p-2 hover:bg-white/10 rounded cursor-pointer transition border border-transparent hover:border-gray-600">
                                            <img
                                                src={res.poster_path || res.profile_path ? `https://image.tmdb.org/t/p/w200${res.poster_path || res.profile_path}` : 'https://via.placeholder.com/50x75?text=No+Img'}
                                                className="w-10 h-14 object-cover rounded bg-gray-800"
                                                alt=""
                                            />
                                            <div>
                                                <p className="font-medium text-white">{res.title || res.name}</p>
                                                <p className="text-xs text-gray-400">
                                                    {res.release_date?.split('-')[0] || res.first_air_date?.split('-')[0]}
                                                    {activeTab === 'acteur' && ` • Popularity: ${(res as any).popularity?.toFixed(0)}`}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};


export default AdminDashboard;
