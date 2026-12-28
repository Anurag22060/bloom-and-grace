export function SavedNotice({ shown }: { shown: boolean }) {
  return (
    <div role="status">
      {shown && (
        <p className="border-rose bg-rose/25 mb-8 border-l-4 px-4 py-3 text-sm">
          You are seeing a saved copy of the catalog while the shop wakes up. Prices and stock will refresh
          on their own.
        </p>
      )}
    </div>
  )
}
