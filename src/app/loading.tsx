// Sayfa geçişlerinde, yeni sayfa sunucudan gelene kadar anında gösterilen iskelet.
// (Olmadığında tıklamadan sonra eski sayfa donmuş gibi bekliyordu.)
export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 flex gap-6">
      <div className="hidden lg:block w-72 shrink-0 animate-pulse bg-gray-200 rounded-lg h-96" />
      <div className="flex-1 space-y-4">
        <div className="animate-pulse bg-gray-200 rounded-lg h-10 w-1/2" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse bg-gray-200 rounded-xl h-44" />
          ))}
        </div>
      </div>
      <div className="hidden xl:block w-72 shrink-0 animate-pulse bg-gray-200 rounded-lg h-96" />
    </div>
  );
}
