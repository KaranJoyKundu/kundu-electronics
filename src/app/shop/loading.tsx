export default function ShopLoading() {
  return (
    <div className="container skeleton-page" role="status" aria-label="Loading">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton-grid">
        {Array.from({ length: 8 }, (_, index) => (
          <div className="skeleton-card" key={index}><div className="skeleton skeleton-media" /><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line skeleton-short" /></div>
        ))}
      </div>
      <span className="visually-hidden">Loading</span>
    </div>
  );
}
