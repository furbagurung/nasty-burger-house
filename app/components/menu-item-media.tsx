import Image from "next/image";
import type { MenuItem } from "../data/menu";

type MenuItemMediaProps = {
  item: MenuItem;
  priority?: boolean;
  sizes: string;
  fit?: "cover" | "contain";
};

function demoImageFor(item: MenuItem) {
  if (item.image) return item.image;
  if (item.category === "burgers") return "/images/signature-beast.webp";
  if (item.category === "beast-boxes") return "/images/beast-box-hero.webp";
  return null;
}

export default function MenuItemMedia({
  item,
  priority = false,
  sizes,
  fit = "cover",
}: MenuItemMediaProps) {
  const image = demoImageFor(item);
  const usesTemporaryImage = Boolean(image && !item.image);

  if (image) {
    return (
      <Image
        src={image}
        unoptimized={image.startsWith("/api/promotions/image/")}
        alt={
          usesTemporaryImage
            ? `${item.name} temporary food photography`
            : item.name
        }
        fill
        sizes={sizes}
        priority={priority}
        style={{ objectFit: fit, objectPosition: "center" }}
      />
    );
  }

  return (
    <div
      className="catalogue-product__placeholder"
      role="img"
      aria-label={`${item.name} image coming soon`}
    >
      <span>NBH</span>
      <small>
        {item.category === "drinks" ? "Drink image" : "Food image"} coming soon
      </small>
    </div>
  );
}
