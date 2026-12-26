import { FullVersion } from './DemoFooter';

export default function OnlyInFullVersion({ title, children }) {
  return (
    <section className="card p-5 md:p-6">
      <p className="section-label">Not in this demo</p>
      <h3 className="section-title mt-1">{title}</h3>
      <p className="section-subtitle max-w-2xl">
        {children} needs the <FullVersion /> with its server.
      </p>
    </section>
  );
}
