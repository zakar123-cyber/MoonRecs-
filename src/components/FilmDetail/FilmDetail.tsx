import { FC, useState, useEffect } from "react";
import { BsFillPlayFill } from "react-icons/bs";
import { GiHamburgerMenu } from "react-icons/gi";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { Link } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import { useCurrentViewportView } from "../../hooks/useCurrentViewportView";
import axios from "../../shared/axios";
import { DetailMovie, DetailTV, FilmInfo } from "../../shared/types";
import { resizeImage } from "../../shared/utils";
import { useAppSelector } from "../../store/hooks";
import RightbarFilms from "../Common/RightbarFilms";
import SearchBox from "../Common/SearchBox";
import Sidebar from "../Common/Sidebar";
import SidebarMini from "../Common/SidebarMini";
import Skeleton from "../Common/Skeleton";
import Title from "../Common/Title";
import Footer from "../Footer/Footer";
import FilmTabInfo from "./FilmTabInfo";

const FilmDetail: FC<FilmInfo> = ({ similar, videos, detail, ...others }) => {
  const currentUser = useAppSelector((state) => state.auth.user);
  const { isMobile } = useCurrentViewportView();
  const [isSidebarActive, setIsSidebarActive] = useState(false);
  const [userRating, setUserRating] = useState(0);

  // Fetch existing rating when component loads
  useEffect(() => {
    const fetchRating = async () => {
      if (!currentUser || !detail?.id) return;

      // Reset rating to 0 first when movie changes
      setUserRating(0);

      try {
        const response = await axios.get(`/movie/${detail.id}/rating`);
        if (response.data.rating !== null) {
          setUserRating(response.data.rating);
        } else {
          setUserRating(0); // Explicitly set to 0 if no rating exists
        }
      } catch (e) {
        console.error("Error fetching rating:", e);
        setUserRating(0); // Reset on error too
      }
    };

    fetchRating();
  }, [currentUser, detail?.id]);

  const rateMovie = async (rating: number) => {
    if (!currentUser) {
      toast.error("Please sign in to rate");
      return;
    }

    try {
      // Toggle behavior: if clicking the same rating, remove it
      if (userRating === rating) {
        // Remove rating
        await axios.delete(`/movie/${detail?.id}/rate`);
        setUserRating(0);
        toast.info("Rating removed");
      } else {
        // Add/update rating
        await axios.post(`/movie/${detail?.id}/rate`, { rating });
        setUserRating(rating);
        toast.success(rating >= 8 ? "Liked!" : "Disliked");
      }
    } catch (e) {
      toast.error("Error updating rating");
    }
  };

  return (
    <>
      {detail && (
        <Title
          value={`${(detail as DetailMovie).title || (detail as DetailTV).name
            } | MoonRecs`}
        />
      )}

      <div className="flex md:hidden justify-between items-center px-5 my-3">
        <Link to="/" className="flex gap-2 items-center">
          <LazyLoadImage
            src="/logo.png"
            className="h-10 w-10 rounded-full object-cover"
          />
          <p className="text-xl text-white font-medium tracking-wider uppercase">
            Moon<span className="text-primary">Recs</span>
          </p>
        </Link>
        <button onClick={() => setIsSidebarActive((prev) => !prev)}>
          <GiHamburgerMenu size={25} />
        </button>
      </div>

      <ToastContainer />

      <div className="flex flex-col md:flex-row">
        {!isMobile && <SidebarMini />}
        {isMobile && (
          <Sidebar
            onCloseSidebar={() => setIsSidebarActive(false)}
            isSidebarActive={isSidebarActive}
          />
        )}

        <div className="flex-grow min-h-screen">
          {/* BACKDROP AND GENERAL INFORMATION */}
          {!detail && (
            <Skeleton className="h-[400px] rounded-bl-2xl "></Skeleton>
          )}
          {detail && (
            <div
              className={`md:h-[400px] h-[300px] rounded-bl-2xl relative overflow-hidden`}
            >
              <div className="absolute top-0 left-0 w-full h-full">
                {videos && videos.find(v => v.type === "Trailer") ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${videos.find(v => v.type === "Trailer")?.key}?autoplay=1&mute=1&controls=0&loop=1&playlist=${videos.find(v => v.type === "Trailer")?.key}`}
                    title="Trailer"
                    className="w-full h-full object-cover pointer-events-none scale-125"
                    allow="autoplay; encrypted-media"
                  ></iframe>
                ) : (
                  <div
                    style={{ backgroundImage: `url(${resizeImage(detail.backdrop_path)})` }}
                    className="w-full h-full bg-cover bg-center bg-no-repeat"
                  />
                )}
              </div>

              <div className="bg-gradient-to-t from-[#1a1a1a] via-[#1a1a1aa1] to-transparent h-full w-full absolute top-0 left-0 rounded-bl-2xl">
                <div className="flex flex-col md:flex-row bottom-[5%] md:bottom-[10%] items-end absolute px-5 md:px-0 w-full max-w-[1000px] left-1/2 -translate-x-1/2">
                  {/* POSTER */}
                  <div className="flex gap-5 items-center">
                    <div className="shrink-0 w-[185px] hidden md:block">
                      <LazyLoadImage
                        src={resizeImage(detail.poster_path, "w185")}
                        effect="opacity"
                        className="w-full h-full object-cover rounded-md shadow-lg"
                        alt="Poster"
                      />
                    </div>
                    {isMobile && (
                      <Link
                        to="watch"
                        className="flex gap-6 items-center pl-6 pr-12 py-3 rounded-full bg-primary text-white hover:bg-blue-600 transition duration-300 mt-24 "
                      >
                        <BsFillPlayFill size={25} />
                        <span className="text-lg font-medium">WATCH</span>
                      </Link>
                    )}
                  </div>

                  {/* FILM TITLE */}
                  <div className="flex-grow md:ml-10 ml-0 mb-4 md:mb-0">
                    <h1 className="text-white text-[35px] md:text-[50px] font-bold leading-tight drop-shadow-md">
                      {(detail as DetailMovie).title || (detail as DetailTV).name}
                    </h1>
                    <ul className="flex gap-3 flex-wrap mt-3">
                      {detail.genres.slice(0, 3).map((genre) => (
                        <li key={genre.id}>
                          <span className="px-3 py-1 border border-white/30 rounded-full text-sm text-white/80 backdrop-blur-sm">
                            {genre.name}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {!isMobile && (
                      <div className="flex gap-4 mt-6">
                        <Link
                          to="watch"
                          className="flex items-center gap-2 px-8 py-3 rounded-full bg-primary text-white hover:bg-blue-600 transition font-bold"
                        >
                          <BsFillPlayFill size={24} />
                          WATCH NOW
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DETAIL INFORMATION */}
          <div className="flex z-20 relative flex-col md:flex-row">
            {!isMobile && (
              <div className="shrink-0 md:max-w-[150px] w-full flex items-center md:flex-col justify-start flex-row gap-20 mt-10 md:border-r border-dark-lighten pt-10">
                <div className="flex flex-col gap-4 items-center">
                  <p className="text-white/60 font-medium text-sm">RATING</p>

                  {/* Like / Dislike Implementation */}
                  <div className="flex flex-col gap-4">

                    <button
                      onClick={() => rateMovie(10)}
                      className={`p-4 rounded-full transition ${userRating >= 8 ? 'bg-green-600 text-white' : 'bg-dark-lighten text-gray-400 hover:text-white'}`}
                      title="I like this"
                    >
                      {/* SVG for Thumbs Up */}
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                      </svg>
                    </button>

                    <button
                      onClick={() => rateMovie(1)}
                      className={`p-4 rounded-full transition ${userRating > 0 && userRating < 5 ? 'bg-red-600 text-white' : 'bg-dark-lighten text-gray-400 hover:text-white'}`}
                      title="I dislike this"
                    >
                      {/* SVG for Thumbs Down */}
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.92m-7 10v5a2 2 0 002 2h.095c.5 0 .905-.405.905-.905 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
                      </svg>
                    </button>
                  </div>

                  <p className="text-xs text-gray-500 mt-2 text-center">Do you like this?</p>
                </div>

                <div className="flex flex-col gap-3 items-center">
                  {detail && (
                    <>
                      <p className="text-white font-medium text-lg">
                        {detail.media_type === "movie"
                          ? "RUNTIME"
                          : "EP LENGTH"}
                      </p>
                      <div className="flex gap-2 items-center">
                        {detail.media_type === "movie" && (
                          <p className="text-2xl">
                            {(detail as DetailMovie).runtime}
                          </p>
                        )}
                        {detail.media_type === "tv" && (
                          <p className="text-2xl">
                            {(detail as DetailTV).episode_run_time[0]}
                          </p>
                        )}
                        <span>min</span>
                      </div>
                    </>
                  )}
                  {!detail && (
                    <>
                      <p className="text-white font-medium text-lg">RUNTIME</p>
                      <Skeleton className="w-14 h-6" />
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="flex-grow min-h-[500px] md:border-r border-dark-lighten md:px-16 px-5 md:py-7 pt-40">
              <FilmTabInfo detail={detail} {...others} />
            </div>

            <div className="shrink-0 md:max-w-[300px] w-full px-6 pt-6">
              <p className="text-white font-medium text-lg mb-5">MEDIA</p>
              <ul className="flex flex-col md:gap-[30px] gap-6">
                {videos &&
                  videos.slice(0, 2).map((video) => (
                    <li key={video.id}>
                      <div className="relative h-0 pb-[56.25%]">
                        <iframe
                          frameBorder="0"
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          title="Video trailer"
                          width="100%"
                          height="100%"
                          src={`https://www.youtube.com/embed/${video.key}?enablejsapi=1&amp;origin=http%3A%2F%2Flocalhost%3A3000&amp;widgetid=1`}
                          id="widget2"
                          className="absolute top-0 left-0 !w-full !h-full"
                        ></iframe>
                      </div>
                      <p className="mt-3 text-lg whitespace-nowrap overflow-hidden text-ellipsis">
                        {video.name}
                      </p>
                    </li>
                  ))}
                {!videos &&
                  [...new Array(2)].map((_, index) => (
                    <li key={index}>
                      <div className="w-full h-0 pb-[56.25%] relative">
                        <Skeleton className="absolute w-full h-full" />
                      </div>
                      <Skeleton className="h-6 w-[70%] mt-3" />
                    </li>
                  ))}
              </ul>
            </div>

            {isMobile && (
              <div className="flex justify-center gap-10 my-6 border-b border-white/10 pb-6">
                <button
                  onClick={() => rateMovie(10)}
                  className={`flex items-center gap-2 px-6 py-2 rounded-full font-medium ${userRating >= 8 ? 'bg-green-600 text-white' : 'bg-dark-lighten text-gray-300'}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                  </svg>
                  Like
                </button>
                <button
                  onClick={() => rateMovie(1)}
                  className={`flex items-center gap-2 px-6 py-2 rounded-full font-medium ${userRating > 0 && userRating < 5 ? 'bg-red-600 text-white' : 'bg-dark-lighten text-gray-300'}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.92m-7 10v5a2 2 0 002 2h.095c.5 0 .905-.405.905-.905 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
                  </svg>
                  Dislike
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 md:max-w-[310px] w-full relative px-6">
          {!isMobile && <SearchBox />}
          <RightbarFilms
            name="Similar / Recommandés"
            films={similar?.filter((item) => item.id !== detail?.id)}
            limitNumber={4}
            isLoading={!similar}
            className="md:mt-24 mt-12"
          />
        </div>
      </div>

      <Footer />
    </>
  );
};

export default FilmDetail;
