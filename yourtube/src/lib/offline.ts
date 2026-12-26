import axiosInstance from "./axiosinstance";

const run = (mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest) =>
  new Promise<any>((resolve, reject) => {
    const open = indexedDB.open("yourtube", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("videos");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("videos", mode);
      const request = action(tx.objectStore("videos"));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });

export const getsaved = () => run("readonly", (store) => store.getAllKeys());
export const getoffline = (userId: string, videoId: string) =>
  run("readonly", (store) => store.get(`${userId}_${videoId}`));
export const removeoffline = (userId: string, videoId: string) =>
  run("readwrite", (store) => store.delete(`${userId}_${videoId}`));

export const savevideo = async (userId: string, video: any) => {
  const res = await axiosInstance.post(`/download/file/${video._id}`, { userId }, { responseType: "blob" });
  const item = { blob: res.data, filename: video.filename || `${video.videotitle}.mp4` };
  await run("readwrite", (store) => store.put(item, `${userId}_${video._id}`));
};

export const errormessage = async (error: any) => {
  const text = await error.response?.data?.text?.();
  return text ? JSON.parse(text).message : "Download failed";
};
