const categories = ["DRINKS", "FOOD", "DRUGS", "SUPPLEMENTS"];

export function Categories() {
  return (
    <section aria-label="Product categories" className="space-y-2">
      <p>Supported categories</p>
      <ul className="space-y-1">
        {categories.map((category) => (
          <li key={category}>{category}</li>
        ))}
      </ul>
    </section>
  );
}
