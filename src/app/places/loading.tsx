export default function Loading() {
  return (
    <div role="status" className="wrap animate-pulse py-10">
      Loading places…
      <div className="tiles mt-6">
        {[1, 2, 3].map((i) => (
          <div className="panel h-80" key={i} />
        ))}
      </div>
    </div>
  );
}
