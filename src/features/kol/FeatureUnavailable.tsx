export function FeatureUnavailable({ title }: { title: string }) {
  return (
    <section role="status" className="space-y-2">
      <h1 className="text-2xl font-bold text-espresso">{title}</h1>
      <p className="text-dust-grey/70">
        This feature is disabled because its current data is not connected to a verified backend source.
      </p>
    </section>
  );
}
