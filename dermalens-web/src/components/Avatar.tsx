import { UserRound } from "lucide-react";

/** Profile photo, or the first letter of the name, or a plain icon. */
export function Avatar({ url, name, className = "" }: { url: string | null; name: string; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#ffd65c] font-extrabold text-[#2b2a10] ${className}`}>
      {url ? (
        // A private blob URL: next/image can't optimise it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      ) : name.trim() ? (
        <span aria-hidden>{name.trim()[0].toUpperCase()}</span>
      ) : (
        <UserRound className="size-[55%]" strokeWidth={2} aria-hidden />
      )}
    </span>
  );
}

/** Centre-crops to a square and re-encodes, which also strips location and other photo metadata. */
export async function avatarFromFile(file: File): Promise<Blob | null> {
  try {
    const image = await createImageBitmap(file, { imageOrientation: "from-image" });
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(512, side);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    image.close();
    return await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.88));
  } catch {
    return null;
  }
}
