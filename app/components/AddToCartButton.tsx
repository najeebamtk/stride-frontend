"use client";

import { useState } from "react";

export default function AddToCartButton({ productName }: { productName: string }) {
  const [added, setAdded] = useState(false);

  function handleClick() {
    setAdded(true);
    // This console.log runs in the BROWSER
    console.log("Added to cart:", productName);
  }

  return (
    <button
      onClick={handleClick}
      style={{ padding: "10px 20px", backgroundColor: added ? "green" : "blue", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}
    >
      {added ? "Added!" : "Add to Cart"}
    </button>
  );
}
