import { Suspense } from "react";
import AddToCartButton from "../../components/AddToCartButton";

const MAGENTO_URL = "https://demo.mage-os.org/graphql";

async function getProduct(slug: string) {
  const response = await fetch(MAGENTO_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `{
        products(filter: { url_key: { eq: "${slug}" } }) {
          items {
            name
            sku
            description { html }
            price_range {
              minimum_price {
                regular_price { value currency }
              }
            }
            small_image { url }
          }
        }
      }`,
    }),
  });

  const data = await response.json();
  return data.data.products.items[0];
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return <p>Product not found.</p>;
  }

  return (
    <div>
      <img
        src={product.small_image.url}
        alt={product.name}
        style={{ width: "200px", borderRadius: "8px" }}
      />
      <h1>{product.name}</h1>
      <p>SKU: {product.sku}</p>
      <p style={{ fontSize: "24px", fontWeight: "bold" }}>
        ${product.price_range.minimum_price.regular_price.value}
      </p>
      <div dangerouslySetInnerHTML={{ __html: product.description.html }} />
      <br />
      <AddToCartButton productName={product.name} />
      <br /><br />
      <a href="/products">← Back to Products</a>
    </div>
  );
}

export default function ProductDetail(props: PageProps<"/products/[slug]">) {
  return (
    <div style={{ padding: "20px" }}>
      <Suspense fallback={<p>Loading product...</p>}>
        <ProductContent params={props.params} />
      </Suspense>
    </div>
  );
}
