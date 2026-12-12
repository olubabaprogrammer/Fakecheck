const categories = ["DRINKS", "FOOD", "DRUGS", "SUPPLEMENTS"];

export function Categories() {
  return (
    <section
      aria-label="Product categories"
      className="landing-section categories"
    >
      <div className="landing-section__inner categories__inner" data-reveal>
        <p className="landing-eyebrow categories__label">Supported categories</p>
        <ul className="categories__list">
          {categories.map((category) => (
            <li className="categories__item" key={category}>
              {category}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
