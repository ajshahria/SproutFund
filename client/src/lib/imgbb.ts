const MAX_BYTES = 32 * 1024 * 1024; // imgBB's limit

/** Uploads an image to imgBB and returns its URL. Error messages can be shown. */
export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Choose an image file, such as a JPG or PNG.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Choose an image smaller than 32 MB.");
  }

  const body = new FormData();
  body.set("image", file);
  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${process.env.NEXT_PUBLIC_IMGBB_API_KEY}`,
    { method: "POST", body },
  ).catch(() => null);
  const json = await response?.json().catch(() => null);
  if (!response?.ok || !json?.data?.url) {
    throw new Error("The image could not be uploaded. Please try again.");
  }
  return json.data.url;
}
