import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductDetail } from "@/components/product-detail";
import { ProductCard } from "@/components/product-card";
import { Providers } from "@/components/providers";
import { products } from "@/lib/catalog";

describe("storefront components", () => {
  it("renders derived product pricing and meaningful link text", () => { render(<ProductCard product={products[0]} />); expect(screen.getByText("40% off")).toBeInTheDocument(); expect(screen.getByRole("link", { name: products[0].name })).toHaveAttribute("href", `/products/${products[0].slug}`); });
  it("requires a variant before adding and announces success", () => { render(<Providers><ProductDetail product={products[0]} /></Providers>); fireEvent.click(screen.getByRole("button", { name: /Add to bag ·/ })); expect(screen.getByText("Choose an available size and color.")).toBeInTheDocument(); fireEvent.click(screen.getByRole("button", { name: "M" })); fireEvent.click(screen.getByRole("button", { name: /Add to bag ·/ })); expect(screen.getByText(/added to your bag/)).toBeInTheDocument(); });
  it("exposes keyboard-operable measurement unit control", () => { render(<Providers><ProductDetail product={products[0]} /></Providers>); const toggle = screen.getByRole("button", { name: "Show centimeters" }); fireEvent.click(toggle); expect(screen.getByRole("button", { name: "Show inches" })).toBeInTheDocument(); });
});

