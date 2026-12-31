import React from "react";
import { StatWithIcon } from "./StatWithIcon";
import { IoDocumentOutline, IoFilmOutline, IoTvOutline } from "react-icons/io5";
import { SimpleGrid } from "@chakra-ui/react";
import { formatBytes } from "../utils/createETAString";

export interface TorrentMovieDataProps {
  quality?: string;
  type?: string;
  size?: number | string;
}

const TorrentMovieData = (props: TorrentMovieDataProps) => {
  return (
    <SimpleGrid gap={3} w="100%" columns={{ base: 2, sm: 3 }} mb={1}>
      <StatWithIcon
        lit
        icon={<IoTvOutline size={16} aria-hidden="true" />}
        label={props.quality}
      />
      <StatWithIcon
        lit
        icon={<IoFilmOutline size={16} aria-hidden="true" />}
        label={props.type}
      />
      <StatWithIcon
        lit
        icon={<IoDocumentOutline size={16} aria-hidden="true" />}
        label={
          typeof props.size === "string"
            ? props.size
            : formatBytes(props.size || 0)
        }
      />
    </SimpleGrid>
  );
};

export default TorrentMovieData;
