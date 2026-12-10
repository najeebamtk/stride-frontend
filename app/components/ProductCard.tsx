export default function ProductCard({ name, price, slug }: { name: string; price: number; slug: string }) {
  return (
    <div style={{ border: "1px solid #ccc", padding: "15px", margin: "10px", borderRadius: "8px" }}>
      <h2><a href={`/products/${slug}`}>{name}</a></h2>
      <p>Price: ${price}</p>
      <button>Add to Cart</button>
    </div>
  );
}
