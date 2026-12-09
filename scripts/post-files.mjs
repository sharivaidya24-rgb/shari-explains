import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { defaultCover, validCoverName, validPostId } from "./posts.mjs";

// Keep public cover URLs relative to each article on both Pages and local previews.
// A CMS upload is stored once in content/media and copied only when a post uses it.
export function uploadPath(value) {
  const prefix = "/uploads/";
  const relative = typeof value === "string" && value.startsWith(prefix)
    ? value.slice(prefix.length)
    : "";
  const segments = relative.split("/");
  const safeSegment = /^[\p{L}\p{N}_-][\p{L}\p{N}\p{M} ._-]*$/u;
  if (!segments.every((part) => safeSegment.test(part)) ||
      !/\.(?:jpe?g|png|webp|avif)$/i.test(relative))
    throw new Error("Choose a cover from the site's image library.");
  return relative;
}

export async function readPostFile(root, id) {
  if (!validPostId(id)) throw new Error("Invalid post address.");
  const content = await readFile(path.join(root, "posts", id, "post.json"), "utf8");
  const source = JSON.parse(content);
  const post = { ...source };
  if (post.id && post.id !== id)
    throw new Error(`Post folder and id must match: ${id}`);
  post.id = id;
  if (post.coverUpload)
    post.cover = "cover" + path.extname(uploadPath(post.coverUpload)).toLowerCase();
  else if (!post.cover)
    post.cover = defaultCover;
  return { post, content, storedCover: source.cover };
}

export async function coverFile(root, post) {
  if (!validPostId(post.id) || !validCoverName(post.cover))
    throw new Error("Invalid article cover.");
  let relativePath = path.join("posts", post.id, post.cover);
  if (post.coverUpload)
    relativePath = path.join("content", "media", uploadPath(post.coverUpload));
  else if (post.cover === defaultCover)
    relativePath = path.join("src", "assets", "favicon.svg");
  const base = await realpath(root);
  const target = path.join(base, relativePath);
  if ((await realpath(target)) !== target || !(await stat(target)).isFile())
    throw new Error(`The cover for ${post.id} must be an image file in the repository.`);
  return target;
}
