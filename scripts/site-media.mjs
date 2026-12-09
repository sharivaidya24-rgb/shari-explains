import path from "node:path";
import { cp, mkdir, realpath, stat } from "node:fs/promises";
import { uploadPath } from "./post-files.mjs";

// Only copy assets selected in the CMS. Unused uploads stay in the library.
export async function copySiteImage(root, out, value) {
  if (!value) return "";
  const relative = uploadPath(value);
  const source = path.join(await realpath(root), "content", "media", relative);
  if (await realpath(source) !== source || !(await stat(source)).isFile())
    throw new Error("Choose an existing image in the media library.");
  const target = path.join(out, "assets", "media", relative);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(source, target);
  return "assets/media/" + relative.split("/").map(encodeURIComponent).join("/");
}
