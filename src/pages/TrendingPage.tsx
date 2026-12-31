import React, { useMemo, useState } from "react";
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Flex,
  Spinner,
  Text,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import PageHeader from "../components/PageHeader";
import { useMutation, useQuery } from "react-query";
import { tmdbClient } from "../utils/tmdbClient";
import PosterGrid from "../components/PosterGrid";
import { MovieResult, TvResult } from "moviedb-promise";
import SegmentedPicker from "../components/SegmentedPicker";
import IosBottomSheet from "../components/ios/IosBottomSheet";
import { createYTSMagnetLink, SectionSM } from "../searchAPIs/yts";
import { YTSClient } from "../utils/YTSClient";
import TorrentDownloadBox from "../components/TorrentDownloadBox";
import TorrentMovieData from "../components/TorrentMovieData";
import SeedsAndPeers from "../components/SeedsAndPeers";
import { providers } from "./SearchPage";
import { useNavigate } from "react-router-dom";
import { SearchPluginsPageQuery } from "./SearchPluginsPage";
import { TorrClient } from "../utils/TorrClient";

const smallImage = "https://image.tmdb.org/t/p/w200";
const originalImage = "https://image.tmdb.org/t/p/original";

// Helper to get browser language, fallback to 'en-US', and map to supported TMDB codes
const getBrowserLanguage = () => {
  const supported = ["en-US", "es-ES", "fr-FR", "de-DE", "pt-BR"];
  const lang =
    typeof navigator !== "undefined" ? navigator.language : "en-US";
  // If supported, use as is, else fallback to 'en-US'
  return supported.includes(lang) ? lang : "en-US";
};

const TrendingPage = () => {
  const tabs = ["Movies", "TV", "TOP 100"];
  const [tab, setTab] = useState(0);

  const [selectedMovie, setSelectedMovie] = useState<MovieResult>();
  const movieBottomSheet = useDisclosure();
  const browserLanguage = getBrowserLanguage();
  const {
    data: trendingMovies,
    isLoading: moviesLoading,
    isError: moviesError,
    refetch: refetchMovies,
  } = useQuery("getTrendingMovies", async () =>
    tmdbClient.trending({
      media_type: "movie",
      time_window: "day",
      language: browserLanguage,
    })
  );

  const [currentPage, setCurrentPage] = useState(1);

  const [topMoviesData, setTopMoviesData] = useState<MovieResult[]>([]);

  const { refetch } = useQuery("getTopMovies", async () => {
    const res = await tmdbClient.movieTopRated({
      page: currentPage,
    });
    setCurrentPage(currentPage + 1);
    setTopMoviesData([...topMoviesData, ...(res?.results ?? [])]);
    return res;
  });

  const handleLoadMore = async () => {
    const newPage = currentPage + 1;
    setCurrentPage(newPage);
    let { data } = await refetch({ queryKey: `getTopMovies:${newPage}` });
    setTopMoviesData([...topMoviesData, ...(data?.results ?? [])]);
  };

  const {
    data: TorrData,
    mutate: getTorrs,
    isLoading: torrsLoading,
  } = useMutation((search: string) =>
    YTSClient.search({
      query_term: search,
    })
  );

  const tvBottomSheet = useDisclosure();
  const [selectedTv, setSelectedTv] = useState<TvResult>();
  const {
    data: trendingTv,
    isLoading: tvLoading,
    isError: tvError,
    refetch: refetchTv,
  } = useQuery("getTrendingTv", async () =>
    tmdbClient.trending({
      media_type: "tv",
      time_window: "day",
      language: browserLanguage,
    })
  );

  const { data: plugins } = useQuery(
    SearchPluginsPageQuery,
    TorrClient.getInstalledPlugins
  );

  const bgColor = useColorModeValue("#F2F2F7", "#2C2C2E");
  const mutedColor = useColorModeValue("#4B5563", "#A1A7B3");

  const push = useNavigate();

  const providerMapper = useMemo(() => {
    return Object.entries(providers)
      .filter(([key]) => key !== "YTS")
      .filter(([key]) =>
        (plugins?.length || 0) > 0 ? true : key !== "plugin"
      );
  }, [plugins?.length]);

  return (
    <>
      <PageHeader title={"Trending"} />
      <Text color={"gray.500"}>Trending Movies and Shows from TMDB</Text>
      
      <Box maxW="420px" mb={5} mt={3}>
        <SegmentedPicker
          ariaLabel="Trending media category"
          options={tabs}
          selected={tab}
          onSelect={setTab}
        />
      </Box>

      {tab === 0 ? (
        moviesLoading ? (
          <Flex py={10} justifyContent="center" gap={2}>
            <Spinner size="sm" color="blue.500" />
            <Text fontSize="sm" color={mutedColor}>Loading trending movies...</Text>
          </Flex>
        ) : moviesError ? (
          <Alert status="error" borderRadius="14px">
            <AlertIcon />
            <Text fontSize="sm" flex={1}>Unable to reach TMDB right now.</Text>
            <Button size="sm" onClick={() => refetchMovies()}>Retry</Button>
          </Alert>
        ) : (
        <Box key="trending-movies" className="iqbit-tab-enter">
        <PosterGrid
          list={(trendingMovies?.results as MovieResult[]) || []}
          keyExtractor={(item) =>
            item?.id?.toString() || Math.random().toString()
          }
          titleExtractor={(movie) => movie?.title || "Unknown Title"}
          images={(movie) => ({
            large: originalImage + movie.poster_path || "",
            small: smallImage + movie.poster_path || "",
          })}
          onSelect={(movie) => {
            const searchTitle = movie?.original_title || movie?.title || "";
            getTorrs(
              `${searchTitle} ${movie?.release_date?.split("-")?.[0] || ""}`
            );
            movieBottomSheet.onOpen();
            setSelectedMovie(movie);
          }}
        />
        </Box>
        )
      ) : tab === 1 ? (
        tvLoading ? (
          <Flex py={10} justifyContent="center" gap={2}>
            <Spinner size="sm" color="blue.500" />
            <Text fontSize="sm" color={mutedColor}>Loading trending TV shows...</Text>
          </Flex>
        ) : tvError ? (
          <Alert status="error" borderRadius="14px">
            <AlertIcon />
            <Text fontSize="sm" flex={1}>Unable to reach TMDB right now.</Text>
            <Button size="sm" onClick={() => refetchTv()}>Retry</Button>
          </Alert>
        ) : (
        <Box key="trending-tv" className="iqbit-tab-enter">
        <PosterGrid
          list={(trendingTv?.results as TvResult[]) || []}
          keyExtractor={(show) =>
            show?.id?.toString() || Math.random().toString()
          }
          titleExtractor={(show) => show?.name || "Unknown Show"}
          images={(show) => ({
            large: originalImage + show.poster_path || "",
            small: smallImage + show.poster_path || "",
          })}
          onSelect={(show) => {
            setSelectedTv(show);
            tvBottomSheet.onOpen();
          }}
        />
        </Box>
        )
      ) : tab === 2 ? (
        <Flex key="trending-top" flexDir={"column"} className="iqbit-tab-enter">
          <PosterGrid
            list={(topMoviesData as MovieResult[]) || []}
            keyExtractor={(item) =>
              item?.id?.toString() || Math.random().toString()
            }
            titleExtractor={(movie) => movie?.title || "Unknown Title"}
            images={(movie) => ({
              large: originalImage + movie.poster_path || "",
              small: smallImage + movie.poster_path || "",
            })}
            onSelect={(movie) => {
               // FIX 3: Apply the same fix to the Top 100 tab
              const searchTitle = movie?.original_title || movie?.title || "";
              getTorrs(
                `${searchTitle} ${movie?.release_date?.split("-")?.[0] || ""}`
              );
              movieBottomSheet.onOpen();
              setSelectedMovie(movie);
            }}
          />
          <Button
            mt={3}
            width={"full"}
            variant={"ghost"}
            colorScheme={"blue"}
            onClick={handleLoadMore}
          >
            Load More
          </Button>
        </Flex>
      ) : null}

      <IosBottomSheet
        modalProps={{ size: "xl" }}
        title={selectedMovie?.title ?? ""}
        disclosure={movieBottomSheet}
      >
        <Flex flexDirection={"column"} gap={4}>
          <SectionSM title={"Download from YTS"}>
            {torrsLoading ? (
              <Flex justifyContent={"center"} w={"full"}>
                <Spinner color={"blue"} mt={3} />
              </Flex>
            ) : (TorrData?.movies?.[0]?.torrents?.length || 0) === 0 ? (
              <Flex flexDirection={"column"} gap={4} w={"100%"}>
                <Text color={mutedColor} fontSize="sm">
                  YTS did not return a direct match. Try another search provider below.
                </Text>
                {providerMapper.map(([key, data]) => (
                  <Flex
                    key={key}
                    flexDirection={{ base: "column", lg: "row" }}
                    alignItems={"center"}
                    gap={3}
                    bg={bgColor}
                    rounded={"lg"}
                    justifyContent={"space-between"}
                    p={3}
                    flexGrow={1}
                    minWidth={{ base: "200px", lg: "100%" }}
                    maxWidth={{ base: "100%", lg: undefined }}
                  >
                    <Flex>{data.logo}</Flex>
                    <Button
                      colorScheme={"blue"}
                      onClick={() =>
                        push("/search", {
                          replace: true,
                          state: {
                            provider: key,
                            query: `${selectedMovie?.original_title || selectedMovie?.title} ${
                              selectedMovie?.release_date?.split("-")?.[0]
                            }`,
                          },
                        })
                      }
                    >
                      Search with {key}
                    </Button>
                  </Flex>
                ))}
              </Flex>
            ) : (
              <Box p={3} rounded={"md"} bgColor={bgColor} w={"full"}>
                <Text>
                  Showing torrents for <b>{TorrData?.movies?.[0].title}</b>{" "}
                  released in <b>{TorrData?.movies?.[0].year}</b>
                </Text>
              </Box>
            )}

            {(TorrData?.movies?.[0].torrents || []).map((torrent) => {
              return (
                <TorrentDownloadBox
                  key={torrent.hash}
                  magnetURL={createYTSMagnetLink(
                    torrent.hash,
                    `${TorrData?.movies[0].title} (${
                      TorrData?.movies[0].year || "--"
                    })` || "Title not found"
                  )}
                >
                  <Flex flexDirection={"column"} width={"100%"}>
                    <TorrentMovieData
                      quality={torrent.quality}
                      type={torrent.type}
                      size={torrent.size_bytes}
                    />
                    <SeedsAndPeers
                      seeds={torrent.seeds.toString()}
                      peers={torrent.peers.toString()}
                    />
                  </Flex>
                </TorrentDownloadBox>
              );
            })}
          </SectionSM>
          <SectionSM title={"Description"}>
            <Text>{selectedMovie?.overview}</Text>
          </SectionSM>
        </Flex>
      </IosBottomSheet>

      <IosBottomSheet
        title={selectedTv?.name ?? ""}
        disclosure={tvBottomSheet}
        modalProps={{ size: "xl" }}
      >
        <Flex flexDirection={"column"} gap={4}>
          <SectionSM title={"Search Torrent"}>
            <Flex
              flexWrap={"wrap"}
              gap={3}
              flexDirection={{ base: "row", lg: "column" }}
              width={"100%"}
            >
              {providerMapper.map(([key, data]) => (
                <Flex
                  key={key}
                  flexDirection={{ base: "column", lg: "row" }}
                  alignItems={"center"}
                  gap={3}
                  bg={bgColor}
                  rounded={"lg"}
                  justifyContent={"space-between"}
                  p={3}
                  flexGrow={1}
                  minWidth={{ base: "200px", lg: "100%" }}
                  maxWidth={{ base: "100%", lg: undefined }}
                >
                  <Flex>{data.logo}</Flex>
                  <Button
                    colorScheme={"blue"}
                    onClick={() =>
                      push("/search", {
                        replace: true,
                        state: { provider: key, query: selectedTv?.original_name || selectedTv?.name },
                      })
                    }
                  >
                    Search with {key}
                  </Button>
                </Flex>
              ))}
            </Flex>
          </SectionSM>
          <SectionSM title={"Description"}>
            <Text>{selectedTv?.overview}</Text>
          </SectionSM>
        </Flex>
      </IosBottomSheet>
    </>
  );
};

export default TrendingPage;
