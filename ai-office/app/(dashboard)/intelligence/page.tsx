export default function IntelligencePage() {
  return (
    <div className="flex flex-col min-h-full">
      <div className="sticky top-0 z-10 flex items-center px-6 h-14 border-b border-zinc-800/60 bg-[#09090B]/90 backdrop-blur-sm">
        <span className="text-sm font-medium text-zinc-100 capitalize">intelligence</span>
      </div>
      <div className="flex-1 flex items-center justify-center p-12">
        <div className="text-center">
          <div className="text-4xl mb-4">🚧</div>
          <div className="text-zinc-400 text-sm">Раздел в разработке</div>
          <div className="text-zinc-600 text-xs mt-1">Phase 2</div>
        </div>
      </div>
    </div>
  );
}
