export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const defaultCover = "shari-explains.svg";
export const validPostId = (id) =>
  typeof id === "string" && id.length <= 240 && /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(id);
export const validCoverName = (name) =>
  name === defaultCover || (typeof name === "string" && /^[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|avif)$/i.test(name));
export function validatePost(post) {
  if (!post || typeof post !== "object") throw new Error("A post is required.");
  if (!validPostId(post.id))
    throw new Error(
      "Use a short URL with letters, numbers, and hyphens.",
    );
  for (const key of ["title", "date", "category", "body", "cover"])
    if (typeof post[key] !== "string" || !post[key].trim())
      throw new Error(`${key} is required.`);
  if (post.title.length > 240)
    throw new Error("Keep the headline under 240 characters.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(post.date) ||
    Number.isNaN(Date.parse(post.date + "T12:00:00Z")) ||
    new Date(post.date + "T12:00:00Z").toISOString().slice(0, 10) !== post.date
  )
    throw new Error("Choose a valid publication date.");
  if (!slugPattern.test(post.category) || post.category.length > 50)
    throw new Error("Choose a topic category.");
  if (!validCoverName(post.cover))
    throw new Error("Choose a JPG, PNG, WebP, or AVIF cover image.");
  if (post.status && !["published", "draft"].includes(post.status))
    throw new Error("Invalid post status.");
  if (post.body.length > 150000) throw new Error("This article is too long.");
  if (
    post.sources &&
    (!Array.isArray(post.sources) ||
      post.sources.some(
        (s) =>
          !s ||
          typeof s.title !== "string" ||
          typeof s.url !== "string" ||
          !/^https?:\/\//.test(s.url),
      ))
  )
    throw new Error("Sources need a title and a full http(s) URL.");
  return post;
}
