import { useCallback, useEffect, useState } from "react";
import { musicApi } from "../services/api";

export interface ArtistSource {
  artist?: string;
  album_title?: string;
  album_id?: string | number | null;
}

const SPLIT = /\s[-–—|]\s|\s*:\s*/;


export const artistFromTitle = (title?: string | null): string => {
  const text = (title ?? "").trim();
  if (!text) return "";
  return (text.split(SPLIT)[0] ?? text).trim() || text;
};


export const albumNameFromTitle = (title?: string | null): string => {
  const text = (title ?? "").trim();
  if (!text) return "";
  const parts = text.split(SPLIT);
  return parts.length > 1 ? parts.slice(1).join(" - ").trim() || text : text;
};

type AlbumLite = { id?: string | number; _id?: string; title?: string };

let cache: Map<string, string> | null = null;
let inflight: Promise<Map<string, string>> | null = null;

const loadMap = (): Promise<Map<string, string>> => {
  if (cache) return Promise.resolve(cache);

  if (!inflight) {
    inflight = musicApi
      .get("/album/all")
      .then((res) => {
        const raw = res.data;
        const list: AlbumLite[] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.albums)
            ? raw.albums
            : Array.isArray(raw?.data)
              ? raw.data
              : [];

        const map = new Map<string, string>();
        list.forEach((a) => {
          const id = a.id ?? a._id;
          if (id != null) map.set(String(id), artistFromTitle(a.title));
        });

        cache = map;
        return map;
      })
      .catch(() => {
        inflight = null;
        return new Map<string, string>();
      });
  }

  return inflight;
};


export function useArtists() {
  const [map, setMap] = useState<Map<string, string>>(cache ?? new Map());

  useEffect(() => {
    let active = true;
    loadMap().then((m) => {
      if (active) setMap(m);
    });
    return () => {
      active = false;
    };
  }, []);

  return useCallback(
    (song?: ArtistSource | null): string => {
      if (!song) return "";
      return (
        song.artist?.trim() ||
        artistFromTitle(song.album_title) ||
        (song.album_id != null ? map.get(String(song.album_id)) ?? "" : "")
      );
    },
    [map]
  );
}