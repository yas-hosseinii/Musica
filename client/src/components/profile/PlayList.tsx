
import { userApi, adminApi } from "../../services/api";

// ساختار اهنگ
export interface Song {
  id: number;
  title: string;
  description: string;
  album_id: number;
  thumbnail: string | null;
  audio: string;
}

// دریافت پلی‌لیست کاربر
export const getMyPlaylist = async (): Promise<string[]> => {
  const { data } = await userApi.get("/user/playlist");

  return data.playlist;
};

// دریافت تمام اهنگ‌ها
export const getAllSongs = async (): Promise<Song[]> => {
  const { data } = await adminApi.get("/songs");

  return data.songs;
};

// دریافت اطلاعات اهنگ‌های پلی‌لیست
export const getPlaylistSongs = async (): Promise<Song[]> => {
  const [playlistIds, songs] = await Promise.all([
    getMyPlaylist(),
    getAllSongs(),
  ]);

  return songs.filter((song) =>
    playlistIds.includes(String(song.id))
  );
};

// حذف اهنگ از پلی‌لیست
export const removeFromPlaylist = async (songId: string) => {
  const { data } = await userApi.delete(
    `/user/playlist/${songId}`
  );

  return data;
};
